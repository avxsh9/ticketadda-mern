/**
 * POST /api/checkout/cashfree/webhook
 *
 * Cashfree calls this URL for all payment events.
 * This is the authoritative fulfillment path — handles the case where
 * the browser disconnects before the return URL fires.
 *
 * Security:
 *   - Verifies HMAC-SHA256 signature (timestamp + rawBody)
 *   - Idempotent — safe to call multiple times
 *   - Never trusts payload data for amounts (uses DB values)
 *
 * Cashfree PG Webhook events handled:
 *   PAYMENT_SUCCESS_WEBHOOK
 *   PAYMENT_FAILED_WEBHOOK
 *   PAYMENT_USER_DROPPED_WEBHOOK
 *   REFUND_STATUS_WEBHOOK
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyCashfreeWebhookSignature } from '@/lib/cashfree';
import { fulfillVerifiedPayment } from '@/lib/ticket-fulfillment';
import { releaseOrderReservation } from '@/lib/inventory';
import { logAudit } from '@/lib/audit';
import { sendRefundEmail } from '@/lib/email';

// Required for raw body reading
export const runtime = 'nodejs';

export async function POST(req: Request) {
  let rawBody: string;

  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: 'Failed to read request body' }, { status: 400 });
  }

  // -------------------------------------------------------------------------
  // 1. Verify Cashfree HMAC-SHA256 Webhook Signature
  // -------------------------------------------------------------------------
  const timestamp = req.headers.get('x-webhook-timestamp') || '';
  const signature = req.headers.get('x-webhook-signature') || '';

  if (!timestamp || !signature) {
    console.warn('[CF Webhook] Missing signature or timestamp headers');
    return NextResponse.json({ error: 'Missing webhook security headers' }, { status: 401 });
  }

  const isSignatureValid = verifyCashfreeWebhookSignature(rawBody, signature, timestamp);
  if (!isSignatureValid) {
    console.warn('[CF Webhook] ⚠️ Invalid webhook signature — request rejected');
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  // -------------------------------------------------------------------------
  // 2. Parse Webhook Payload
  // -------------------------------------------------------------------------
  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const eventType: string = payload.type || payload.event_type || '';
  const data = payload.data || {};

  console.log(`[CF Webhook] Event: ${eventType} | Order: ${data.order?.order_id || 'unknown'}`);

  // -------------------------------------------------------------------------
  // 3. PAYMENT_SUCCESS_WEBHOOK
  // -------------------------------------------------------------------------
  if (eventType === 'PAYMENT_SUCCESS_WEBHOOK') {
    return await handlePaymentSuccess(data, payload);
  }

  // -------------------------------------------------------------------------
  // 4. PAYMENT_FAILED_WEBHOOK
  // -------------------------------------------------------------------------
  if (eventType === 'PAYMENT_FAILED_WEBHOOK') {
    return await handlePaymentFailed(data);
  }

  // -------------------------------------------------------------------------
  // 5. PAYMENT_USER_DROPPED_WEBHOOK
  //    User abandoned checkout — order should be left RESERVED to allow retry
  // -------------------------------------------------------------------------
  if (eventType === 'PAYMENT_USER_DROPPED_WEBHOOK') {
    console.log(`[CF Webhook] User dropped payment for order: ${data.order?.order_id}`);
    // Do NOT release reservation here — user may still retry within TTL window
    return NextResponse.json({ received: true, action: 'user_dropped_noted' }, { status: 200 });
  }

  // -------------------------------------------------------------------------
  // 6. REFUND_STATUS_WEBHOOK
  // -------------------------------------------------------------------------
  if (eventType === 'REFUND_STATUS_WEBHOOK') {
    return await handleRefundWebhook(data);
  }

  // Unknown event type — acknowledge receipt but take no action
  console.log(`[CF Webhook] Unhandled event type: ${eventType}`);
  return NextResponse.json({ received: true, action: 'ignored' }, { status: 200 });
}

// =============================================================================
// HANDLER: Payment Success
// =============================================================================
async function handlePaymentSuccess(data: any, rawPayload: any) {
  const cfOrderId = data.order?.cf_order_id ? String(data.order.cf_order_id) : null;
  const internalOrderId = data.order?.order_id; // This is our internal order.id
  const cfPaymentId = data.payment?.cf_payment_id
    ? String(data.payment.cf_payment_id)
    : undefined;
  const paymentMethod = data.payment?.payment_method
    ? Object.keys(data.payment.payment_method)[0]?.toUpperCase()
    : 'ONLINE';

  if (!internalOrderId) {
    console.warn('[CF Webhook] Payment success: missing order_id in payload');
    return NextResponse.json({ received: true, action: 'ignored_no_order_id' }, { status: 200 });
  }

  try {
    const result = await fulfillVerifiedPayment(
      internalOrderId,
      cfOrderId || internalOrderId,
      cfPaymentId,
      paymentMethod,
      rawPayload
    );

    if (result.alreadyFulfilled) {
      console.log(`[CF Webhook] Order ${internalOrderId} already fulfilled (idempotent ack)`);
    } else {
      console.log(
        `[CF Webhook] ✅ Order ${internalOrderId} fulfilled — ${result.tickets.length} tickets issued`
      );
    }

    return NextResponse.json({ received: true, action: 'fulfilled' }, { status: 200 });
  } catch (err: any) {
    console.error(`[CF Webhook] Fulfillment error for order ${internalOrderId}:`, err);
    // Return 500 so Cashfree retries the webhook
    return NextResponse.json(
      { error: err.message || 'Fulfillment failed' },
      { status: 500 }
    );
  }
}

// =============================================================================
// HANDLER: Payment Failed
// =============================================================================
async function handlePaymentFailed(data: any) {
  const internalOrderId = data.order?.order_id;
  const cfOrderId = data.order?.cf_order_id ? String(data.order.cf_order_id) : null;
  const errorReason =
    data.payment?.payment_message ||
    data.error_details?.error_reason ||
    'Payment declined';

  if (!internalOrderId) {
    return NextResponse.json({ received: true, action: 'ignored' }, { status: 200 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: internalOrderId },
    });

    if (!order || order.status === 'PAID') {
      // Already paid (race condition) — don't rollback
      return NextResponse.json({ received: true, action: 'no_action_order_paid' }, { status: 200 });
    }

    if (['FAILED', 'EXPIRED'].includes(order.status)) {
      // Already failed — idempotent
      return NextResponse.json({ received: true, action: 'already_failed' }, { status: 200 });
    }

    // Release inventory reservation
    await releaseOrderReservation(internalOrderId);

    // Update payment record
    await prisma.payment.updateMany({
      where: { orderId: internalOrderId, gateway: 'CASHFREE' },
      data: {
        status: 'FAILED',
        errorDetails: JSON.stringify({ reason: errorReason, cfOrderId }),
      },
    });

    await logAudit({
      actorRole: 'SYSTEM',
      action: 'PAYMENT_FAILED_WEBHOOK',
      resourceType: 'ORDER',
      resourceId: internalOrderId,
      payload: { cfOrderId, errorReason },
    });

    console.log(`[CF Webhook] ❌ Payment failed for order ${internalOrderId}: ${errorReason}`);
    return NextResponse.json({ received: true, action: 'failed_recorded' }, { status: 200 });
  } catch (err: any) {
    console.error('[CF Webhook] Error handling payment failure:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// =============================================================================
// HANDLER: Refund Status Update
// =============================================================================
async function handleRefundWebhook(data: any) {
  const refundId = data.refund?.cf_refund_id
    ? String(data.refund.cf_refund_id)
    : data.refund?.refund_id;
  const refundStatus = data.refund?.refund_status?.toUpperCase();
  const internalOrderId = data.order?.order_id;

  if (!refundId || !refundStatus) {
    return NextResponse.json({ received: true, action: 'ignored' }, { status: 200 });
  }

  try {
    let dbStatus = 'INITIATED';
    if (refundStatus === 'SUCCESS') dbStatus = 'PROCESSED';
    else if (refundStatus === 'CANCELLED' || refundStatus === 'FAILED') dbStatus = 'FAILED';
    else if (refundStatus === 'PENDING') dbStatus = 'INITIATED';

    // Find refund by gatewayRefundId
    const refundRecord = await prisma.refund.findFirst({
      where: {
        OR: [
          { gatewayRefundId: refundId },
          { gatewayRefundId: data.refund?.refund_id },
        ],
      },
    });

    if (refundRecord) {
      await prisma.refund.update({
        where: { id: refundRecord.id },
        data: {
          status: dbStatus,
          processedAt: refundStatus === 'SUCCESS' ? new Date() : undefined,
          notes: JSON.stringify({ cfStatus: refundStatus, cfRefundId: refundId }),
        },
      });

      // Dispatch refund notification asynchronously
      sendRefundEmail(refundRecord.id, dbStatus as any).catch((err) => {
        console.error(`[CF Webhook] Failed to dispatch refund email for ${refundRecord.id}:`, err);
      });
    } else {
      await prisma.refund.updateMany({
        where: {
          OR: [
            { gatewayRefundId: refundId },
            { gatewayRefundId: data.refund?.refund_id },
          ],
        },
        data: {
          status: dbStatus,
          processedAt: refundStatus === 'SUCCESS' ? new Date() : undefined,
          notes: JSON.stringify({ cfStatus: refundStatus, cfRefundId: refundId }),
        },
      });
    }

    // If refund succeeded, mark order as REFUNDED
    if (refundStatus === 'SUCCESS' && internalOrderId) {
      await prisma.order.updateMany({
        where: { id: internalOrderId },
        data: { status: 'REFUNDED' },
      });

      // Mark associated tickets as REFUNDED
      await prisma.ticket.updateMany({
        where: { orderId: internalOrderId },
        data: { status: 'REFUNDED' },
      });
    }

    await logAudit({
      actorRole: 'SYSTEM',
      action: 'REFUND_STATUS_WEBHOOK',
      resourceType: 'ORDER',
      resourceId: internalOrderId || undefined,
      payload: { refundId, refundStatus, dbStatus },
    });

    console.log(`[CF Webhook] Refund ${refundId} → ${dbStatus}`);
    return NextResponse.json({ received: true, action: 'refund_updated' }, { status: 200 });
  } catch (err: any) {
    console.error('[CF Webhook] Refund webhook error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
