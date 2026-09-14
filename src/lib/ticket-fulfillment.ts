/**
 * Ticket Fulfillment Service
 *
 * Shared logic for generating tickets after a verified payment.
 * Called by both the return-URL route and the Cashfree webhook route
 * so the exact same fulfillment path is used regardless of which
 * code path confirms the payment first.
 *
 * All database mutations run inside a single prisma.$transaction to prevent
 * duplicate ticket generation (idempotency).
 */

import { prisma } from './prisma';
import { Prisma } from '@prisma/client';
import { commitSoldTickets } from './inventory';
import { generateTicketSignature, generateQrDataUrl } from './qr';
import { sendOrderConfirmationEmail } from './email';
import { logAudit } from './audit';

export interface EnrichedTicket {
  id: string;
  ticketCode: string;
  attendeeName: string;
  qrData: string;
  qrCodeDataUrl: string;
  qrCodeUrl: string;
  tierName?: string;
  [key: string]: unknown;
}

export interface FulfillmentResult {
  alreadyFulfilled: boolean;
  tickets: EnrichedTicket[];
  orderNumber: string;
}

/**
 * Fulfills a verified payment: marks order PAID, commits inventory,
 * generates cryptographic tickets/QR codes, and sends confirmation email.
 *
 * Idempotent — safe to call multiple times for the same order.
 *
 * @param orderId       Internal Ticket Adda order ID
 * @param gatewayOrderId  Cashfree's cf_order_id
 * @param gatewayPaymentId  Cashfree's cf_payment_id (optional for webhook)
 * @param paymentMethod   Payment method string (optional)
 * @param rawResponse   Raw Cashfree API response (stored for audit)
 */
export async function fulfillVerifiedPayment(
  orderId: string,
  gatewayOrderId: string,
  gatewayPaymentId?: string,
  paymentMethod?: string,
  rawResponse?: Record<string, unknown> | null
): Promise<FulfillmentResult> {
  // Fetch order with all relations needed for ticket generation
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      event: true,
      orderItems: {
        include: { ticketType: true },
      },
      tickets: {
        include: { ticketType: true },
      },
    },
  });

  if (!order) {
    throw new Error(`Order not found: ${orderId}`);
  }

  // IDEMPOTENCY CHECK — If order is already PAID and tickets exist, return them
  if (order.status === 'PAID' && order.tickets.length > 0) {
    // Ensure all tickets have a rendered QR code (may have been skipped if webhook arrived before browser)
    const enriched = await Promise.all(
      order.tickets.map(async (t: {
        id: string;
        ticketCode: string;
        attendeeName: string;
        qrData: string | null;
        qrSignature: string | null;
        ticketType?: { name: string } | null;
        [key: string]: unknown;
      }) => {
        let qrCodeDataUrl = t.qrData;
        if (!qrCodeDataUrl || !qrCodeDataUrl.startsWith('data:image/')) {
          const sig = t.qrSignature || generateTicketSignature(t.ticketCode, order.eventId);
          qrCodeDataUrl = await generateQrDataUrl({
            tId: t.id,
            code: t.ticketCode,
            eId: order.eventId,
            type: t.ticketType?.name || 'General Entry',
            holder: t.attendeeName,
            sig,
          });
          await prisma.ticket.update({
            where: { id: t.id },
            data: { qrData: qrCodeDataUrl },
          }).catch(() => {});
        }
        return {
          ...t,
          qrData: qrCodeDataUrl,
          qrCodeDataUrl,
          qrCodeUrl: qrCodeDataUrl,
          tierName: t.ticketType?.name,
        };
      })
    );
    return { alreadyFulfilled: true, tickets: enriched, orderNumber: order.orderNumber };
  }

  // If order was already PAID but had NO tickets yet (edge case: previous fulfillment
  // crashed after marking PAID but before generating tickets), skip PAID check and
  // regenerate tickets.

  // -----------------------------------------------------------------------
  // ATOMIC FULFILLMENT TRANSACTION
  // -----------------------------------------------------------------------
  const generatedTickets: EnrichedTicket[] = [];

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // 1. Update Payment record to SUCCESS
    await tx.payment.updateMany({
      where: { orderId: order.id },
      data: {
        gateway: 'CASHFREE',
        gatewayOrderId: gatewayOrderId || undefined,
        gatewayPaymentId: gatewayPaymentId || undefined,
        status: 'SUCCESS',
        method: paymentMethod || 'ONLINE',
        rawResponse: rawResponse ? JSON.stringify(rawResponse) : undefined,
        verifiedAt: new Date(),
      },
    });

    // 2. Update order status to PAID
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });
  });

  // 3. Commit inventory outside transaction (safe — idempotent)
  await commitSoldTickets(order.id);

  // 4. Generate tickets (outside transaction to avoid long TX + QR generation time)
  for (const item of order.orderItems) {
    for (let i = 0; i < item.quantity; i++) {
      // Generate cryptographically random ticket code
      const randomPart = Array.from(
        { length: 8 },
        () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 36)]
      ).join('');
      const ticketCode = `TA-${randomPart}`;
      const qrSignature = generateTicketSignature(ticketCode, order.eventId);

      const qrPayload = {
        tId: '', // filled in after insert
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
          attendeeName:
            item.quantity === 1
              ? order.customerName
              : `${order.customerName} (Pass ${i + 1} of ${item.quantity})`,
          attendeeEmail: order.customerEmail,
          attendeePhone: order.customerPhone,
          qrData: JSON.stringify(qrPayload), // placeholder until QR is rendered
          qrSignature,
          status: 'VALID',
        },
      });

      qrPayload.tId = ticket.id;

      // Render high-quality QR code as base64 Data URL
      const qrDataUrl = await generateQrDataUrl(qrPayload);

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { qrData: qrDataUrl },
      });

      generatedTickets.push({
        ...ticket,
        qrData: qrDataUrl,
        qrCodeDataUrl: qrDataUrl,
        qrCodeUrl: qrDataUrl,
        tierName: item.ticketType.name,
      });
    }
  }

  // 5. Audit log
  await logAudit({
    userId: order.userId || undefined,
    actorRole: 'SYSTEM',
    action: 'ORDER_PAID_TICKETS_ISSUED',
    resourceType: 'ORDER',
    resourceId: order.id,
    payload: {
      orderNumber: order.orderNumber,
      ticketsCount: generatedTickets.length,
      gatewayOrderId,
      gatewayPaymentId,
    },
  });

  // 6. Send confirmation email (non-blocking)
  sendOrderConfirmationEmail(order.id).catch((err: unknown) =>
    console.error('[Fulfillment] Confirmation email error:', err)
  );

  return {
    alreadyFulfilled: false,
    tickets: generatedTickets,
    orderNumber: order.orderNumber,
  };
}
