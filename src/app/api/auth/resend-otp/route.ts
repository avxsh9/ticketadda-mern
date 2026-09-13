import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashOtp, generateNumericOtp } from '@/lib/password';
import { sendOtpEmail } from '@/lib/email';

const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_EXPIRY_MINUTES = 10;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email address is required.' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();

    // 1. Rate limit
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const hourlyCount = await prisma.otpVerification.count({
      where: {
        identifier: cleanEmail,
        createdAt: { gt: oneHourAgo },
      },
    });

    if (hourlyCount >= OTP_MAX_REQUESTS_PER_HOUR) {
      return NextResponse.json(
        { error: 'Maximum OTP request limit reached for this hour. Please try again later.' },
        { status: 429 }
      );
    }

    // 2. Cooldown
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
            error: `Please wait ${cooldownRemaining}s before requesting a new code.`,
            cooldownRemainingSeconds: cooldownRemaining,
          },
          { status: 429 }
        );
      }
    }

    // 3. Invalidate prior codes
    await prisma.otpVerification.updateMany({
      where: { identifier: cleanEmail, usedAt: null },
      data: { usedAt: new Date() },
    });

    // 4. Generate fresh OTP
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

    // 5. Send via Hostinger SMTP
    const emailResult = await sendOtpEmail(cleanEmail, otp, 'Verification Code');
    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || 'Failed to dispatch verification code.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `A fresh verification code has been dispatched to ${cleanEmail}.`,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error: any) {
    console.error('Resend OTP error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
