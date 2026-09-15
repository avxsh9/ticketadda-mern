/**
 * POST /api/checkout/initiate
 *
 * Step 1 of checkout:
 *   - Validate ticket selections & quantities (server-side)
 *   - Calculate true server-side price (never trust client price)
 *   - Reserve ticket inventory with a 10-minute TTL lock
 *   - Create an Order record in RESERVED state
 *   - Create a Cashfree Order Session
 *   - Return the paymentSessionId to the frontend for the Cashfree JS SDK
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { reserveTicketQuantities } from '@/lib/inventory';
import { createCashfreeOrderSession } from '@/lib/cashfree';
import { getCurrentUser } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      eventId,
      items, // Array of { ticketTypeId: string, quantity: number }
      customerName,
      customerEmail,
      customerPhone,
      couponCode,
    } = body;

    // -----------------------------------------------------------------------
    // 1. Input Validation
    // -----------------------------------------------------------------------
    if (!eventId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Valid event and ticket selections are required' },
        { status: 400 }
      );
    }

    if (!customerName || !customerEmail || !customerPhone) {
      return NextResponse.json(
        { error: 'Customer name, email and phone number are required' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    // -----------------------------------------------------------------------
    // 2. Strict Email Verification Security Check
    // -----------------------------------------------------------------------
    const sessionUser = await getCurrentUser();
    const cleanCustomerEmail = customerEmail.toLowerCase().trim();

    // If not authenticated with this email, verify that an OTP was verified within the last 30 minutes
    const isSessionEmailMatch = sessionUser && sessionUser.email.toLowerCase().trim() === cleanCustomerEmail;
    if (!isSessionEmailMatch) {
      const recentOtp = await prisma.otpVerification.findFirst({
        where: {
          identifier: cleanCustomerEmail,
          purpose: { in: ['CHECKOUT_VERIFICATION', 'LOGIN', 'SIGNUP', 'VERIFICATION'] },
          usedAt: {
            gte: new Date(Date.now() - 30 * 60 * 1000), // verified within last 30 mins
          },
        },
      });

      if (!recentOtp) {
        return NextResponse.json(
          {
            error: 'Security verification required: Please verify the OTP code sent to your email to confirm ticket pass delivery.',
            requireEmailVerification: true,
          },
          { status: 403 }
        );
      }
    }

    // -----------------------------------------------------------------------
    // 3. Fetch ticket types from DB — server-side price authority
    // -----------------------------------------------------------------------
    const ticketTypeIds = items.map((i: any) => i.ticketTypeId);

    const dbTicketTypes = await prisma.ticketType.findMany({
      where: {
        id: { in: ticketTypeIds },
        eventId,
        status: 'ACTIVE',
      },
    });

    if (dbTicketTypes.length !== ticketTypeIds.length) {
      return NextResponse.json(
        { error: 'One or more selected ticket tiers are invalid or unavailable' },
        { status: 400 }
      );
    }

    let subtotalInPaise = 0;
    const validatedItems: {
      ticketTypeId: string;
      quantity: number;
      unitPriceInPaise: number;
      subtotalInPaise: number;
    }[] = [];

    for (const item of items) {
      const tier = dbTicketTypes.find((t) => t.id === item.ticketTypeId);
      if (!tier) continue;

      const qty = parseInt(item.quantity, 10);
      if (isNaN(qty) || qty <= 0 || qty > tier.maxPerOrder) {
        return NextResponse.json(
          {
            error: `Invalid quantity for "${tier.name}". Max allowed per order is ${tier.maxPerOrder}.`,
          },
          { status: 400 }
        );
      }

      const itemSubtotal = tier.priceInPaise * qty;
      subtotalInPaise += itemSubtotal;

      validatedItems.push({
        ticketTypeId: tier.id,
        quantity: qty,
        unitPriceInPaise: tier.priceInPaise,
        subtotalInPaise: itemSubtotal,
      });
    }

    if (subtotalInPaise <= 0) {
      return NextResponse.json(
        { error: 'Total order value cannot be zero' },
        { status: 400 }
      );
    }

    // -----------------------------------------------------------------------
    // 3. Optional Coupon Validation & Discount Calculation
    // -----------------------------------------------------------------------
    let discountInPaise = 0;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: String(couponCode).toUpperCase().trim() },
      });

      if (
        coupon &&
        coupon.isActive &&
        (!coupon.eventId || coupon.eventId === eventId) &&
        (!coupon.validUntil || new Date(coupon.validUntil) > new Date()) &&
        (!coupon.maxUses || coupon.usedCount < coupon.maxUses)
      ) {
        if (coupon.minOrderInPaise > 0 && subtotalInPaise < coupon.minOrderInPaise) {
          // Silently ignore — minimum not met
        } else if (coupon.discountType === 'PERCENTAGE') {
          discountInPaise = Math.round((subtotalInPaise * coupon.discountValue) / 100);
          if (coupon.maxDiscountInPaise && discountInPaise > coupon.maxDiscountInPaise) {
            discountInPaise = coupon.maxDiscountInPaise;
          }
        } else {
          discountInPaise = Math.min(coupon.discountValue, subtotalInPaise);
        }
      }
    }

    // Platform fee: 2% convenience charge + 18% GST on convenience fee
    const platformFeeInPaise = Math.round(subtotalInPaise * 0.02);
    const gstInPaise = Math.round(platformFeeInPaise * 0.18);
    const totalAmountInPaise = Math.max(
      0,
      subtotalInPaise - discountInPaise + platformFeeInPaise + gstInPaise
    );

    if (totalAmountInPaise <= 0) {
      return NextResponse.json(
        { error: 'Final order amount cannot be zero after discounts' },
        { status: 400 }
      );
    }

    // -----------------------------------------------------------------------
    // 4. Create Order & OrderItems in DB (status: RESERVED)
    // -----------------------------------------------------------------------
    const orderNumber = `TA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minute TTL

    let finalUserId = sessionUser?.userId || null;
    if (!finalUserId && customerEmail) {
      const existingUser = await prisma.user.findUnique({
        where: { email: customerEmail.toLowerCase().trim() },
        select: { id: true },
      });
      if (existingUser) {
        finalUserId = existingUser.id;
      }
    }

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: finalUserId,
        eventId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.toLowerCase().trim(),
        customerPhone: customerPhone.trim(),
        subtotalInPaise,
        discountInPaise,
        platformFeeInPaise,
        gstInPaise,
        totalAmountInPaise,
        currency: 'INR',
        status: 'RESERVED',
        expiresAt,
        orderItems: {
          create: validatedItems.map((v) => ({
            ticketTypeId: v.ticketTypeId,
            quantity: v.quantity,
            unitPriceInPaise: v.unitPriceInPaise,
            subtotalInPaise: v.subtotalInPaise,
          })),
        },
      },
    });

    // -----------------------------------------------------------------------
    // 5. Atomically reserve inventory with 10-min TTL
    // -----------------------------------------------------------------------
    const reservationResult = await reserveTicketQuantities(
      order.id,
      validatedItems.map((v) => ({ ticketTypeId: v.ticketTypeId, quantity: v.quantity }))
    );

    if (!reservationResult.success) {
      // Roll back order to FAILED state
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'FAILED' },
      });
      return NextResponse.json({ error: reservationResult.error }, { status: 409 });
    }

    // -----------------------------------------------------------------------
    // 6. Create Cashfree Order Session
    // -----------------------------------------------------------------------
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    // IMPORTANT: returnUrl must go through our server-side verification route first
    // That route queries Cashfree API, verifies payment, fulfills order, THEN redirects to UI
    const returnUrl = `${appUrl}/api/checkout/cashfree/return?orderId=${order.id}&orderNumber=${order.orderNumber}`;
    const notifyUrl = `${appUrl}/api/checkout/cashfree/webhook`;

    const cashfreeSession = await createCashfreeOrderSession({
      orderId: order.id,
      amountInPaise: totalAmountInPaise,
      currency: 'INR',
      customerName: customerName.trim(),
      customerEmail: customerEmail.toLowerCase().trim(),
      customerPhone: customerPhone.trim(),
      customerId: sessionUser?.userId || `guest_${order.id}`,
      returnUrl,
      notifyUrl,
      note: `Ticket Adda booking — ${orderNumber}`,
    });

    // -----------------------------------------------------------------------
    // 7. Record Payment attempt in DB
    // -----------------------------------------------------------------------
    await prisma.payment.create({
      data: {
        orderId: order.id,
        gateway: 'CASHFREE',
        gatewayOrderId: cashfreeSession.cfOrderId,
        amountInPaise: totalAmountInPaise,
        currency: 'INR',
        status: 'INITIATED',
        rawResponse: JSON.stringify(cashfreeSession.rawResponse),
      },
    });

    // -----------------------------------------------------------------------
    // 8. Audit Log
    // -----------------------------------------------------------------------
    await logAudit({
      userId: sessionUser?.userId,
      actorRole: sessionUser ? 'CUSTOMER' : 'SYSTEM',
      action: 'ORDER_INITIATED',
      resourceType: 'ORDER',
      resourceId: order.id,
      payload: {
        orderNumber,
        cashfreeCfOrderId: cashfreeSession.cfOrderId,
        totalAmountInPaise,
        itemCount: validatedItems.length,
      },
    });

    // -----------------------------------------------------------------------
    // 9. Return session data to frontend
    // -----------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        subtotalInPaise,
        discountInPaise,
        platformFeeInPaise,
        gstInPaise,
        totalAmountInPaise,
        totalFormatted: `₹${(totalAmountInPaise / 100).toFixed(2)}`,
        expiresAt,
      },
      cashfree: {
        paymentSessionId: cashfreeSession.paymentSessionId,
        cfOrderId: cashfreeSession.cfOrderId,
        orderId: cashfreeSession.orderId,
        amount: cashfreeSession.orderAmount,
        currency: cashfreeSession.orderCurrency,
        env: (process.env.CASHFREE_ENV || 'TEST').toUpperCase() === 'PRODUCTION' ? 'production' : 'sandbox',
      },
    });
  } catch (error: any) {
    console.error('[Checkout Initiate] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Checkout initiation failed' },
      { status: 500 }
    );
  }
}
