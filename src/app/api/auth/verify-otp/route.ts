import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyOtp } from '@/lib/password';
import { signJwtToken } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth-server';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, otp } = body;
    const rawEmail = email || body.identifier;

    if (!rawEmail || !otp) {
      return NextResponse.json({ error: 'Email address and 6-digit verification code are required' }, { status: 400 });
    }

    const cleanEmail = String(rawEmail).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    const cleanOtp = String(otp).trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return NextResponse.json({ error: 'Please enter a valid 6-digit numeric verification code' }, { status: 400 });
    }

    // 1. Find the latest unexpired, unused OTP record for this exact email
    const otpRecord = await prisma.otpVerification.findFirst({
      where: {
        identifier: cleanEmail,
        purpose: { in: ['LOGIN', 'SIGNUP', 'VERIFICATION'] },
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: 'Verification code has expired or is invalid. Please request a new code.' },
        { status: 400 }
      );
    }

    // 2. Enforce Attempt Limits (Max 5 attempts before lockout)
    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.otpVerification.update({
        where: { id: otpRecord.id },
        data: { usedAt: new Date() },
      });
      return NextResponse.json(
        { error: 'Maximum verification attempts exceeded. Code has been invalidated. Please request a fresh OTP.' },
        { status: 429 }
      );
    }

    // 3. Cryptographic Verification
    const isMatch = await verifyOtp(cleanOtp, otpRecord.codeHash);
    if (!isMatch) {
      const nextAttempts = otpRecord.attempts + 1;
      await prisma.otpVerification.update({
        where: { id: otpRecord.id },
        data: { attempts: nextAttempts },
      });

      const remaining = MAX_OTP_ATTEMPTS - nextAttempts;
      return NextResponse.json(
        {
          error: `Incorrect verification code. ${remaining > 0 ? `${remaining} attempt${remaining > 1 ? 's' : ''} remaining.` : 'Code locked. Please request a new one.'}`,
          attemptsRemaining: Math.max(0, remaining),
        },
        { status: 400 }
      );
    }

    // 4. Mark OTP as successfully redeemed
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    // 5. Account Resolution & Real User State Machine
    let user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    let isNewUser = false;
    let requiresPhone = false;

    if (!user) {
      // Create new customer account strictly bound to this verified email
      isNewUser = true;
      requiresPhone = true;
      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: cleanEmail.split('@')[0],
          role: 'CUSTOMER',
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          isPhoneVerified: false,
        },
      });
    } else {
      // Update email verification status
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          emailVerifiedAt: user.emailVerifiedAt || new Date(),
        },
      });
      // Existing user without phone will be prompted to add mobile number
      requiresPhone = !user.phone;
    }

    // 6. Account Status Check
    if (user.status === 'SUSPENDED' || user.status === 'DISABLED') {
      return NextResponse.json(
        { error: `Account has been ${user.status.toLowerCase()}. Please contact support@ticketadda.in.` },
        { status: 403 }
      );
    }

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

    // 7. Issue Signed JWT Session Cookie
    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    const response = NextResponse.json({
      success: true,
      message: 'Email verified successfully. Welcome to Ticket Adda!',
      requiresPhone,
      isNewUser,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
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
    console.error('Verify OTP error:', error);
    return NextResponse.json({ error: error.message || 'Verification failed' }, { status: 500 });
  }
}
