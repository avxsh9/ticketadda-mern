import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, hashOtp, generateNumericOtp } from '@/lib/password';
import { sendOtpEmail } from '@/lib/email';

const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_EXPIRY_MINUTES = 10;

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
    const { name, email, phone, password, confirmPassword, accountType = 'BUYER' } = body;
    const targetRole = accountType === 'ORGANIZER' ? 'ORGANIZER' : 'CUSTOMER';

    // 1. Basic validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Please enter your full name (minimum 2 characters).' }, { status: 400 });
    }

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json({ error: 'Please enter your 10-digit mobile number.' }, { status: 400 });
    }

    const cleanPhone = normalizePhone(phone);
    // Indian mobile numbers in E.164: +91 followed by 10 digits (length 13)
    const digitsOnly = cleanPhone.replace(/[^\d]/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number.' }, { status: 400 });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    if (password !== confirmPassword) {
      return NextResponse.json({ error: 'Passwords do not match. Please re-enter carefully.' }, { status: 400 });
    }

    // 2. Check existing user
    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existingUser && existingUser.isEmailVerified && existingUser.passwordHash) {
      return NextResponse.json(
        { error: 'An account with this email address already exists. Please sign in.' },
        { status: 409 }
      );
    }

    // Check if phone number is already registered by another user
    const existingPhoneUser = await prisma.user.findFirst({
      where: {
        phone: cleanPhone,
        email: { not: cleanEmail },
      },
    });

    if (existingPhoneUser) {
      const isSynthetic = existingPhoneUser.email.endsWith('@phone.ticketadda.in');
      const isUnverifiedTest = !existingPhoneUser.isEmailVerified && !existingPhoneUser.passwordHash;
      const isTrashed = existingPhoneUser.status === 'TRASHED' || existingPhoneUser.status === 'DISABLED';

      // If attached to a dead synthetic/trashed account, release it so real user can sign up
      if (isSynthetic || isUnverifiedTest || isTrashed) {
        await prisma.user.update({
          where: { id: existingPhoneUser.id },
          data: { phone: null },
        });
      } else {
        return NextResponse.json(
          { error: 'This mobile number is already registered with another account. Please sign in or use a different mobile number.' },
          { status: 409 }
        );
      }
    }

    // 3. Hash password securely with bcrypt
    const passwordHash = await hashPassword(password);

    // 4. Rate limiting on OTP dispatch
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const hourlyCount = await prisma.otpVerification.count({
      where: {
        identifier: cleanEmail,
        createdAt: { gt: oneHourAgo },
      },
    });

    if (hourlyCount >= OTP_MAX_REQUESTS_PER_HOUR) {
      return NextResponse.json(
        { error: 'Maximum verification requests exceeded for this hour. Please try again later.' },
        { status: 429 }
      );
    }

    // Check cooldown
    const latestOtp = await prisma.otpVerification.findFirst({
      where: { identifier: cleanEmail },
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

    // 5. Create or update user in unverified state
    let createdUserId = '';
    if (existingUser) {
      createdUserId = existingUser.id;
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          name: name.trim(),
          phone: cleanPhone,
          passwordHash,
          role: targetRole,
          isEmailVerified: false,
          emailVerifiedAt: null,
        },
      });
    } else {
      const newUser = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: name.trim(),
          phone: cleanPhone,
          passwordHash,
          role: targetRole,
          isEmailVerified: false,
          isPhoneVerified: false,
        },
      });
      createdUserId = newUser.id;
    }

    // Auto-link any prior guest or offline orders made with this email address
    await prisma.order.updateMany({
      where: {
        customerEmail: cleanEmail,
        userId: null,
      },
      data: {
        userId: createdUserId,
      },
    });

    // If signed up as an ORGANIZER, ensure an Organizer company record exists
    if (targetRole === 'ORGANIZER' && createdUserId) {
      const existingOrg = await prisma.organizer.findFirst({
        where: { userId: createdUserId },
      });

      if (!existingOrg) {
        const orgName = `${name.trim()}'s Productions`;
        const slug =
          name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') +
          '-' +
          Math.floor(100 + Math.random() * 900);

        await prisma.organizer.create({
          data: {
            userId: createdUserId,
            companyName: orgName,
            slug,
            contactEmail: cleanEmail,
            contactPhone: cleanPhone,
            isVerified: true,
          },
        });
      }
    }

    // 6. Invalidate prior unused OTPs
    await prisma.otpVerification.updateMany({
      where: {
        identifier: cleanEmail,
        usedAt: null,
      },
      data: { usedAt: new Date() },
    });

    // 7. Generate 6-digit OTP & store hash
    const otp = generateNumericOtp(6);
    const codeHash = await hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.otpVerification.create({
      data: {
        identifier: cleanEmail,
        codeHash,
        purpose: 'SIGNUP',
        expiresAt,
      },
    });

    // 8. Dispatch verification code via Hostinger SMTP
    const emailResult = await sendOtpEmail(cleanEmail, otp, 'Account Verification');

    if (!emailResult.success) {
      console.error(`[Signup] Failed to dispatch OTP email to ${cleanEmail}: ${emailResult.error}`);
      return NextResponse.json(
        { error: emailResult.error || 'Failed to send verification code. Please check your email and try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}.`,
      email: cleanEmail,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error: any) {
    console.error('Signup error:', error);

    // Map Prisma unique constraint violations (P2002) to human-friendly summaries
    if (error?.code === 'P2002' || error?.message?.includes('Unique constraint')) {
      const target = error?.meta?.target || [];
      const errorMsg = String(error?.message || '');

      if (target.includes('phone') || errorMsg.includes('phone')) {
        return NextResponse.json(
          { error: 'This mobile number is already registered with another account. Please sign in or use a different number.' },
          { status: 409 }
        );
      }
      if (target.includes('email') || errorMsg.includes('email')) {
        return NextResponse.json(
          { error: 'An account with this email address already exists. Please sign in.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: 'An account with these details already exists. Please sign in.' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'We were unable to complete your registration right now. Please check your information and try again.' },
      { status: 500 }
    );
  }
}
