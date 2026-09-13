import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';
import { commitSoldTickets, releaseOrderReservation } from '@/lib/inventory';
import { generateTicketSignature, generateQrDataUrl } from '@/lib/qr';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { logAudit } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';

    // 1. Signature Verification
    const isWebhookSecretConfigured =
      process.env.RAZORPAY_WEBHOOK_SECRET &&
      !process.env.RAZORPAY_WEBHOOK_SECRET.includes('placeholder');

    if (isWebhookSecretConfigured) {
      const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
      if (!isValid) {
        console.warn('⚠️ [RAZORPAY WEBHOOK] Invalid HMAC webhook signature rejected.');
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
      }
    }

    const payload = JSON.parse(rawBody);
    const eventType = payload.event;
    console.log(`\n🔔 [RAZORPAY WEBHOOK RECEIVED] Event: ${eventType} | ID: ${payload.payload?.payment?.entity?.id || payload.payload?.order?.entity?.id}`);

    // ========================================================
    // EVENT 1: PAYMENT CAPTURED or ORDER PAID
    // ========================================================
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderEntity = payload.payload?.order?.entity;

      const gatewayOrderId = paymentEntity?.order_id || orderEntity?.id;
      const gatewayPaymentId = paymentEntity?.id;

      if (!gatewayOrderId) {
        return NextResponse.json({ status: 'ignored', reason: 'no_order_id' }, { status: 200 });
      }

      // Find order by gatewayOrderId or receipt/notes
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { payments: { some: { gatewayOrderId } } },
            { orderNumber: orderEntity?.receipt || paymentEntity?.notes?.orderNumber },
          ],
        },
        include: {
          event: true,
          orderItems: { include: { ticketType: true } },
          tickets: true,
        },
      });

      if (!order) {
        console.warn(`[WEBHOOK] Order for gatewayOrderId ${gatewayOrderId} not found.`);
        return NextResponse.json({ status: 'ignored', reason: 'order_not_found' }, { status: 200 });
      }

      // IDEMPOTENCY CHECK: If already paid and tickets generated, ignore duplicate webhook
      if (order.status === 'PAID') {
        return NextResponse.json({ status: 'success', message: 'Order already fulfilled (idempotent)' }, { status: 200 });
      }

      // Update payment record
      await prisma.payment.updateMany({
        where: { orderId: order.id },
        data: {
          gatewayOrderId,
          gatewayPaymentId: gatewayPaymentId || undefined,
          status: 'SUCCESS',
          method: paymentEntity?.method || 'ONLINE',
          verifiedAt: new Date(),
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
      });

      // Commit reserved inventory to permanent sold count
      await commitSoldTickets(order.id);

      // Generate digital tickets if not already present
      if (order.tickets.length === 0) {
        for (const item of order.orderItems) {
          for (let i = 0; i < item.quantity; i++) {
            const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
            const ticketCode = `TA-DAN-${item.ticketType.category.substring(0, 3)}-${randomSuffix}${Math.floor(100 + Math.random() * 900)}`;
            const qrSignature = generateTicketSignature(ticketCode, order.eventId);

            const qrPayload = {
              tId: '',
              code: ticketCode,
              eId: order.eventId,
              type: item.ticketType.name,
              holder: order.customerName,
              sig: qrSignature,
            };

            const ticket = await prisma.ticket.create({
              data: {
                orderId: order.id,
                orderItemId: item.id,
                ticketTypeId: item.ticketTypeId,
                ticketCode,
                attendeeName: `${order.customerName} (Pass #${i + 1})`,
                attendeeEmail: order.customerEmail,
                attendeePhone: order.customerPhone,
                qrData: JSON.stringify(qrPayload),
                qrSignature,
                status: 'VALID',
              },
            });

            qrPayload.tId = ticket.id;
            await prisma.ticket.update({
              where: { id: ticket.id },
              data: { qrData: JSON.stringify(qrPayload) },
            });
          }
        }
      }

      // Dispatch confirmation email
      await sendOrderConfirmationEmail(order.id);

      await logAudit({
        userId: order.userId || undefined,
        actorRole: 'SYSTEM',
        action: 'ORDER_FULFILLED_VIA_WEBHOOK',
        resourceType: 'ORDER',
        resourceId: order.id,
        payload: { gatewayOrderId, gatewayPaymentId, amount: order.totalAmountInPaise },
      });

      return NextResponse.json({ success: true, message: 'Order fulfilled successfully' }, { status: 200 });
    }

    // ========================================================
    // EVENT 2: PAYMENT FAILED
    // ========================================================
    if (eventType === 'payment.failed') {
      const paymentEntity = payload.payload?.payment?.entity;
      const gatewayOrderId = paymentEntity?.order_id;

      if (gatewayOrderId) {
        const order = await prisma.order.findFirst({
          where: { payments: { some: { gatewayOrderId } } },
        });

        if (order && order.status !== 'PAID') {
          // Release reservation back to pool
          await releaseOrderReservation(order.id);

          await prisma.payment.updateMany({
            where: { orderId: order.id },
            data: {
              status: 'FAILED',
              errorDetails: JSON.stringify(paymentEntity?.error_description || 'Payment declined by bank'),
            },
          });

          await prisma.order.update({
            where: { id: order.id },
            data: { status: 'FAILED' },
          });

          await logAudit({
            userId: order.userId || undefined,
            actorRole: 'SYSTEM',
            action: 'PAYMENT_FAILED_WEBHOOK',
            resourceType: 'ORDER',
            resourceId: order.id,
            payload: { gatewayOrderId, error: paymentEntity?.error_description },
          });
        }
      }

      return NextResponse.json({ success: true, message: 'Payment failure recorded and hold released' }, { status: 200 });
    }

    return NextResponse.json({ status: 'ignored', message: `Unhandled event type: ${eventType}` }, { status: 200 });
  } catch (error: any) {
    console.error('Razorpay webhook processing error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
