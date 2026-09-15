import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePassword, generateNumericOtp, hashOtp } from '@/lib/password';
import { signJwtToken } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth-server';
import { sendOtpEmail } from '@/lib/email';
import { sendWhatsAppAuthOtp, getWhatsAppConfig, maskPhone } from '@/lib/whatsapp';

const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_EXPIRY_MINUTES = 5;

/**
 * Normalizes phone numbers to standard E.164 format (e.g. +919876543210)
 */
function normalizePhone(rawPhone: string): string {
  let cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (!cleaned.startsWith('+')) {
    if (cleaned.length === 10) {
      cleaned = '+91' + cleaned;
    } else {
      cleaned = '+' + cleaned;
    }
  }
  return cleaned;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, phone, password, requestOtp } = body;

    const isPhoneLogin = Boolean(phone && !email);
    let identifier = '';

    if (isPhoneLogin) {
      const cleanPhone = normalizePhone(phone);
      if (cleanPhone.length < 10) {
        return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number' }, { status: 400 });
      }
      identifier = cleanPhone;
    } else if (email) {
      identifier = email.toLowerCase().trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(identifier)) {
        return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    // ========================================================
    // MODE 1: OTP REQUEST (Production Email OTP & Feature-flagged WhatsApp)
    // ========================================================
    if (requestOtp) {
      // 1. Feature Flag Guard on Phone / WhatsApp OTP
      if (isPhoneLogin) {
        const isWhatsAppEnabled = process.env.WHATSAPP_OTP_ENABLED === 'true';
        if (!isWhatsAppEnabled) {
          return NextResponse.json(
            { error: 'WhatsApp OTP is currently coming soon. Please sign in with your email address.' },
            { status: 403 }
          );
        }
      }

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      // 2. Rate Limiting: Max 5 requests per hour for this identifier
      const hourlyCount = await prisma.otpVerification.count({
        where: {
          identifier,
          createdAt: { gt: oneHourAgo },
        },
      });

      if (hourlyCount >= OTP_MAX_REQUESTS_PER_HOUR) {
        return NextResponse.json(
          { error: 'Maximum OTP request limit reached for this hour. Please try again later.' },
          { status: 429 }
        );
      }

      // 3. Resend Cooldown: Must wait 60s since last request
      const latestOtp = await prisma.otpVerification.findFirst({
        where: { identifier },
        orderBy: { createdAt: 'desc' },
      });

      if (latestOtp) {
        const secondsSinceLast = Math.floor((Date.now() - latestOtp.createdAt.getTime()) / 1000);
        if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
          const cooldownRemaining = OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast;
          return NextResponse.json(
            {
              error: `Please wait ${cooldownRemaining}s before requesting a new verification code.`,
              cooldownRemainingSeconds: cooldownRemaining,
            },
            { status: 429 }
          );
        }
      }

      // 4. Invalidate all prior unused OTP codes for this identifier (New OTP invalidates old OTPs)
      await prisma.otpVerification.updateMany({
        where: {
          identifier,
          purpose: 'LOGIN',
          usedAt: null,
        },
        data: { usedAt: new Date() },
      });

      // 5. Generate cryptographically secure 6-digit OTP & store hash
      const otp = generateNumericOtp(6);
      const codeHash = await hashOtp(otp);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000); // 5 minutes TTL

      await prisma.otpVerification.create({
        data: {
          identifier,
          codeHash,
          purpose: 'LOGIN',
          expiresAt,
        },
      });

      // 6. Provider Dispatch
      if (isPhoneLogin) {
        const { isConfigured } = getWhatsAppConfig();
        if (!isConfigured) {
          return NextResponse.json({ error: 'WhatsApp service is temporarily unavailable.' }, { status: 503 });
        }

        const result = await sendWhatsAppAuthOtp(identifier, otp);
        if (!result.success) {
          console.error(`[Login] WhatsApp OTP dispatch failed for ${maskPhone(identifier)}: ${result.error}`);
          return NextResponse.json(
            { error: 'Failed to send WhatsApp verification code. Please sign in with email.' },
            { status: 502 }
          );
        }

        return NextResponse.json({
          success: true,
          channel: 'WhatsApp',
          message: `Verification code dispatched to your WhatsApp.`,
          cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
        });
      } else {
        // Dispatch Email OTP via Hostinger SMTP
        const emailResult = await sendOtpEmail(identifier, otp, 'Login / Verification');

        if (!emailResult.success) {
          console.error(`[Login] Failed to dispatch OTP email to ${identifier}: ${emailResult.error}`);
          return NextResponse.json(
            { error: emailResult.error || 'Failed to dispatch verification code. Please check your email and try again.' },
            { status: 502 }
          );
        }

        return NextResponse.json({
          success: true,
          channel: 'Email',
          message: `Verification code dispatched to ${identifier}`,
          cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
        });
      }
    }

    // ========================================================
    // MODE 2: PASSWORD LOGIN (Staff / Admin Portal)
    // ========================================================
    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { phone: identifier },
        ],
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Invalid login credentials' }, { status: 401 });
    }

    if (user.status === 'SUSPENDED' || user.status === 'DISABLED') {
      return NextResponse.json({ error: `Account has been ${user.status.toLowerCase()}. Please contact support.` }, { status: 403 });
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid login credentials' }, { status: 401 });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      await prisma.otpVerification.updateMany({
        where: { identifier: user.email, usedAt: null },
        data: { usedAt: new Date() },
      });

      const otp = generateNumericOtp(6);
      const codeHash = await hashOtp(otp);
      await prisma.otpVerification.create({
        data: {
          identifier: user.email,
          codeHash,
          purpose: 'SIGNUP',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      await sendOtpEmail(user.email, otp, 'Email Verification');

      return NextResponse.json({
        requiresVerification: true,
        email: user.email,
        message: 'Please verify your email address to complete sign in. A verification code has been dispatched.',
      });
    }

    // Update last active
    await prisma.user.update({
      where: { id: user.id },
      data: { updatedAt: new Date() },
    });

    // Auto-link any prior guest or offline orders made with this email address
    if (user.email) {
      await prisma.order.updateMany({
        where: {
          customerEmail: user.email.toLowerCase().trim(),
          userId: null,
        },
        data: {
          userId: user.id,
        },
      });
    }

    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
