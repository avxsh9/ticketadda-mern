import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyOtp } from '@/lib/password';
import { signJwtToken } from '@/lib/jwt';
import { AUTH_COOKIE_NAME } from '@/lib/auth-server';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, otp, name, phone } = body;

    if (!email || !otp) {
      return NextResponse.json({ error: 'Email address and 6-digit verification code are required' }, { status: 400 });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const cleanOtp = String(otp).trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      return NextResponse.json({ error: 'Please enter a valid 6-digit verification code' }, { status: 400 });
    }

    // 1. Find latest unexpired, unused checkout OTP for this email
    const otpRecord = await prisma.otpVerification.findFirst({
      where: {
        identifier: cleanEmail,
        purpose: 'CHECKOUT_VERIFICATION',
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

    // 2. Enforce attempt limits
    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.otpVerification.update({
        where: { id: otpRecord.id },
        data: { usedAt: new Date() },
      });
      return NextResponse.json(
        { error: 'Maximum attempts exceeded. Please request a fresh code.' },
        { status: 429 }
      );
    }

    // 3. Cryptographically verify OTP hash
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
          error: `Incorrect verification code. ${remaining > 0 ? `${remaining} attempt${remaining > 1 ? 's' : ''} remaining.` : 'Code locked. Request a new code.'}`,
          attemptsRemaining: Math.max(0, remaining),
        },
        { status: 400 }
      );
    }

    // 4. Mark OTP as used
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    // 5. Account Resolution: Find or create user
    let user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: name ? String(name).trim() : cleanEmail.split('@')[0],
          phone: phone ? String(phone).trim() : null,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          ...(name && !user.name ? { name: String(name).trim() } : {}),
          ...(phone && !user.phone ? { phone: String(phone).trim() } : {}),
        },
      });
    }

    // 6. Generate authenticated session token
    const token = signJwtToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    const isProduction = process.env.NODE_ENV === 'production';
    const response = NextResponse.json({
      success: true,
      verified: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    // Set HTTP-only secure cookie
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('[Checkout Verify OTP] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Verification failed. Please try again.' },
      { status: 500 }
    );
  }
}
