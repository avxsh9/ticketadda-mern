/**
 * GET /api/checkout/cashfree/poll?orderId=xxx
 *
 * Lightweight endpoint polled by the payment/return page when
 * status is "pending". Returns the current order status from DB.
 *
 * This avoids exposing Cashfree credentials to the frontend while
 * allowing the UI to detect when an async webhook has fulfilled the order.
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get('orderId');

  if (!orderId) {
    return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, orderNumber: true, paidAt: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paidAt: order.paidAt,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
