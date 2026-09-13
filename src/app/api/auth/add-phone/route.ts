import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-server';
import { prisma } from '@/lib/prisma';

/**
 * Normalizes Indian mobile number to E.164 (+91XXXXXXXXXX)
 */
function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  return null;
}

/**
 * POST /api/auth/add-phone
 * Onboards the user's mobile number immediately after email verification.
 * Requires authenticated session.
 * Stores phone as unverified (isPhoneVerified = false).
 */
export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { phone } = body;

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number' }, { status: 400 });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210)' },
        { status: 400 }
      );
    }

    // Check if phone is already linked to another account
    const existing = await prisma.user.findFirst({
      where: {
        phone: normalizedPhone,
        NOT: { id: session.userId },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'This mobile number is already linked to another account. Please enter a different number.' },
        { status: 409 }
      );
    }

    // Save phone to user account (unverified for now per specification)
    const updated = await prisma.user.update({
      where: { id: session.userId },
      data: {
        phone: normalizedPhone,
        isPhoneVerified: false,
        phoneVerifiedAt: null,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        role: true,
        isEmailVerified: true,
        isPhoneVerified: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Mobile number linked successfully.',
      user: updated,
    });
  } catch (error: any) {
    console.error('[Add Phone] Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
