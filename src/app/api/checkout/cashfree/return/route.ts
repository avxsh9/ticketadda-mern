/**
 * GET/POST /api/checkout/cashfree/return
 *
 * Cashfree redirects the customer here after payment attempt.
 * This route performs server-side verification by querying Cashfree
 * API directly — NEVER trusts query params from the browser.
 *
 * Flow:
 *   1. Extract orderId from query param (set in return_url by us)
 *   2. Find the Cashfree gatewayOrderId from DB
 *   3. Call Cashfree API to get authoritative order status
 *   4. If PAID → fulfill (idempotent)
 *   5. Redirect to /payment/return page with result
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCashfreeOrder, getCashfreeOrderPayments } from '@/lib/cashfree';
import { fulfillVerifiedPayment } from '@/lib/ticket-fulfillment';
import { releaseOrderReservation } from '@/lib/inventory';
import { logAudit } from '@/lib/audit';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET(req: Request) {
  return handleReturn(req);
}

export async function POST(req: Request) {
  return handleReturn(req);
}

async function handleReturn(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');
    const orderNumber = searchParams.get('orderNumber');

    if (!orderId) {
      return NextResponse.redirect(`${APP_URL}/payment/return?status=error&reason=missing_order_id`);
    }

    // Fetch internal order + payment record
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=error&reason=order_not_found&orderNumber=${orderNumber || ''}`
      );
    }

    // Already fulfilled — redirect to success
    if (order.status === 'PAID') {
      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=success&orderId=${orderId}&orderNumber=${order.orderNumber}`
      );
    }

    // Get Cashfree gateway order ID from payment record
    const paymentRecord = order.payments.find((p) => p.gateway === 'CASHFREE');
    const cfOrderId = paymentRecord?.gatewayOrderId;

    if (!cfOrderId) {
      console.error(`[CF Return] No Cashfree payment record for order ${orderId}`);
      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=error&reason=payment_record_missing&orderId=${orderId}`
      );
    }

    // -----------------------------------------------------------------------
    // Query Cashfree for authoritative order status
    // -----------------------------------------------------------------------
    let cfOrder: any;
    try {
      cfOrder = await getCashfreeOrder(order.id);
    } catch (err) {
      console.error(`[CF Return] Failed to fetch Cashfree order status for ${cfOrderId}:`, err);
      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=pending&orderId=${orderId}&orderNumber=${order.orderNumber}`
      );
    }

    const cfStatus = cfOrder.order_status?.toUpperCase();
    console.log(`[CF Return] Order ${orderId} | CF Status: ${cfStatus}`);

    if (cfStatus === 'PAID') {
      // Get payment details for fulfillment metadata
      let cfPaymentId: string | undefined;
      let paymentMethod: string | undefined;

      try {
        const payments = await getCashfreeOrderPayments(order.id);
        if (payments.length > 0) {
          const successPayment = payments.find((p: any) => p.payment_status === 'SUCCESS') || payments[0];
          cfPaymentId = successPayment?.cf_payment_id
            ? String(successPayment.cf_payment_id)
            : undefined;
          paymentMethod = successPayment?.payment_method
            ? Object.keys(successPayment.payment_method)[0]?.toUpperCase()
            : 'ONLINE';
        }
      } catch (_) {
        // Non-critical — proceed without payment details
      }

      // Fulfill order (idempotent)
      await fulfillVerifiedPayment(
        orderId,
        cfOrderId,
        cfPaymentId,
        paymentMethod,
        cfOrder
      );

      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=success&orderId=${orderId}&orderNumber=${order.orderNumber}`
      );
    }

    if (cfStatus === 'ACTIVE') {
      // Payment still in-flight (user may have closed the window before redirect)
      return NextResponse.redirect(
        `${APP_URL}/payment/return?status=pending&orderId=${orderId}&orderNumber=${order.orderNumber}`
      );
    }

    // EXPIRED | TERMINATED | any other failure state
    // Release reservation
    if (['RESERVED', 'PENDING'].includes(order.status)) {
      await releaseOrderReservation(orderId);
    }

    await prisma.payment.updateMany({
      where: { orderId: order.id, gateway: 'CASHFREE' },
      data: { status: 'FAILED', errorDetails: `CF Order Status: ${cfStatus}` },
    });

    await prisma.order.updateMany({
      where: { id: orderId, status: { notIn: ['PAID', 'EXPIRED'] } },
      data: { status: 'FAILED' },
    });

    await logAudit({
      userId: order.userId || undefined,
      actorRole: 'SYSTEM',
      action: 'PAYMENT_FAILED_RETURN',
      resourceType: 'ORDER',
      resourceId: orderId,
      payload: { cfOrderId, cfStatus },
    });

    return NextResponse.redirect(
      `${APP_URL}/payment/return?status=failed&orderId=${orderId}&orderNumber=${order.orderNumber}`
    );
  } catch (error: any) {
    console.error('[CF Return] Unhandled error:', error);
    return NextResponse.redirect(`${APP_URL}/payment/return?status=error&reason=server_error`);
  }
}
