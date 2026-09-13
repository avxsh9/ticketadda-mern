import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { code, eventId, orderSubtotalInPaise } = await req.json();

    if (!code) {
      return NextResponse.json({ error: 'Coupon code is required' }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase().trim() },
    });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json({ valid: false, error: 'Invalid or inactive coupon code.' }, { status: 400 });
    }

    if (coupon.eventId && coupon.eventId !== eventId) {
      return NextResponse.json({ valid: false, error: 'This coupon is not valid for this event.' }, { status: 400 });
    }

    const now = new Date();
    if (coupon.validUntil && coupon.validUntil < now) {
      return NextResponse.json({ valid: false, error: 'This coupon has expired.' }, { status: 400 });
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ valid: false, error: 'Coupon usage limit reached.' }, { status: 400 });
    }

    if (orderSubtotalInPaise < coupon.minOrderInPaise) {
      return NextResponse.json(
        {
          valid: false,
          error: `Minimum order amount of ₹${(coupon.minOrderInPaise / 100).toFixed(0)} required for this code.`,
        },
        { status: 400 }
      );
    }

    let discountInPaise = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discountInPaise = Math.round((orderSubtotalInPaise * coupon.discountValue) / 100);
      if (coupon.maxDiscountInPaise && discountInPaise > coupon.maxDiscountInPaise) {
        discountInPaise = coupon.maxDiscountInPaise;
      }
    } else {
      // FLAT discount
      discountInPaise = Math.min(coupon.discountValue, orderSubtotalInPaise);
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountInPaise,
      discountFormatted: `₹${(discountInPaise / 100).toFixed(2)}`,
      message: `Coupon "${coupon.code}" applied! You saved ₹${(discountInPaise / 100).toFixed(0)}.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
