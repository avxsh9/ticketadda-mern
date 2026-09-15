import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateNumericOtp, hashOtp } from '@/lib/password';
import { sendOtpEmail } from '@/lib/email';

const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_EXPIRY_MINUTES = 10;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, name } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    // Rate limiting: Max 5 requests per hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const hourlyCount = await prisma.otpVerification.count({
      where: {
        identifier: cleanEmail,
        purpose: 'CHECKOUT_VERIFICATION',
        createdAt: { gte: oneHourAgo },
      },
    });

    if (hourlyCount >= OTP_MAX_REQUESTS_PER_HOUR) {
      return NextResponse.json(
        { error: 'Too many verification code requests. Please wait a few minutes before trying again.' },
        { status: 429 }
      );
    }

    // Cooldown check (60 seconds)
    const latestOtp = await prisma.otpVerification.findFirst({
      where: {
        identifier: cleanEmail,
        purpose: 'CHECKOUT_VERIFICATION',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (latestOtp) {
      const secondsSinceLast = Math.floor((Date.now() - new Date(latestOtp.createdAt).getTime()) / 1000);
      if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
        const remaining = OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast;
        return NextResponse.json(
          {
            error: `Please wait ${remaining} second${remaining > 1 ? 's' : ''} before requesting a new code.`,
            cooldownRemaining: remaining,
          },
          { status: 429 }
        );
      }
    }

    // Invalidate prior unused checkout OTPs for this email
    await prisma.otpVerification.updateMany({
      where: {
        identifier: cleanEmail,
        purpose: 'CHECKOUT_VERIFICATION',
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    // Generate cryptographically secure 6-digit numeric OTP
    const rawOtp = generateNumericOtp(6);
    const codeHash = await hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // Persist OTP record
    await prisma.otpVerification.create({
      data: {
        identifier: cleanEmail,
        codeHash,
        purpose: 'CHECKOUT_VERIFICATION',
        expiresAt,
        attempts: 0,
      },
    });

    // Dispatch OTP email
    const emailResult = await sendOtpEmail(cleanEmail, rawOtp, 'Ticket Pass Delivery Verification');
    if (!emailResult.success) {
      console.error(`[Checkout OTP] Failed to send email to ${cleanEmail}: ${emailResult.error}`);
      return NextResponse.json(
        { error: 'Unable to send verification email. Please double check your email address and try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}.`,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
  } catch (error: any) {
    console.error('[Checkout Send OTP] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to dispatch verification code.' },
      { status: 500 }
    );
  }
}
