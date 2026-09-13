import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { commitSoldTickets } from '@/lib/inventory';
import { generateTicketSignature, generateQrDataUrl } from '@/lib/qr';
import { sendOrderConfirmationEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentMethod,
    } = body;

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment confirmation parameters' }, { status: 400 });
    }

    // 1. Fetch Order and Payment records
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        event: true,
        orderItems: {
          include: { ticketType: true },
        },
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.status === 'PAID') {
      // Idempotency: order already fulfilled
      const existingTickets = await prisma.ticket.findMany({
        where: { orderId: order.id },
        include: { ticketType: true },
      });
      const formatted = await Promise.all(
        existingTickets.map(async (t) => {
          let qrCodeDataUrl = t.qrData;
          if (!qrCodeDataUrl || !qrCodeDataUrl.startsWith('data:image/')) {
            const qrSignature = t.qrSignature || generateTicketSignature(t.ticketCode, order.eventId);
            qrCodeDataUrl = await generateQrDataUrl({
              tId: t.id,
              code: t.ticketCode,
              eId: order.eventId,
              type: t.ticketType?.name || 'General Entry',
              holder: t.attendeeName,
              sig: qrSignature,
            });
            await prisma.ticket.update({
              where: { id: t.id },
              data: { qrData: qrCodeDataUrl, qrSignature },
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
      return NextResponse.json({
        success: true,
        orderNumber: order.orderNumber,
        tickets: formatted,
      });
    }

    // 2. Server-side Razorpay Signature Verification
    const isSignatureValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isSignatureValid) {
      await prisma.payment.updateMany({
        where: { orderId: order.id, gatewayOrderId: razorpay_order_id },
        data: {
          status: 'FAILED',
          errorDetails: 'Invalid HMAC signature received from client',
        },
      });
      return NextResponse.json({ error: 'Payment verification failed. Signature mismatch.' }, { status: 400 });
    }

    // 3. Update Payment record to SUCCESS
    await prisma.payment.updateMany({
      where: { orderId: order.id, gatewayOrderId: razorpay_order_id },
      data: {
        gatewayPaymentId: razorpay_payment_id,
        gatewaySignature: razorpay_signature,
        status: 'SUCCESS',
        method: paymentMethod || 'UPI/Card',
        verifiedAt: new Date(),
      },
    });

    // 4. Update Order status to PAID
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });

    // 5. Commit reserved inventory to permanently sold
    await commitSoldTickets(order.id);

    // 6. Generate individualized digital tickets with cryptographic QR codes
    const generatedTickets = [];

    for (const item of order.orderItems) {
      for (let i = 0; i < item.quantity; i++) {
        const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const ticketCode = `TA-DAN-${item.ticketType.category.substring(0, 3)}-${randomSuffix}${Math.floor(100 + Math.random() * 900)}`;

        const qrSignature = generateTicketSignature(ticketCode, order.eventId);

        const qrPayload = {
          tId: '', // populated below
          code: ticketCode,
          eId: order.eventId,
          type: item.ticketType.name,
          holder: order.customerName,
          sig: qrSignature,
        };

        // Create ticket record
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
        const qrDataUrl = await generateQrDataUrl(qrPayload);

        // Update qrData with completed payload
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

    // 7. Audit Log & Email Confirmation
    await prisma.auditLog.create({
      data: {
        userId: order.userId,
        action: 'ORDER_PAID_TICKETS_ISSUED',
        resourceType: 'ORDER',
        resourceId: order.id,
        payload: JSON.stringify({
          orderNumber: order.orderNumber,
          ticketsCount: generatedTickets.length,
          paymentId: razorpay_payment_id,
        }),
      },
    });

    // Send confirmation email
    await sendOrderConfirmationEmail(order.id).catch((err) =>
      console.error('Confirmation email dispatch error:', err)
    );

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      customerEmail: order.customerEmail,
      tickets: generatedTickets,
    });
  } catch (error: any) {
    console.error('Checkout verification error:', error);
    return NextResponse.json({ error: error.message || 'Payment verification failed' }, { status: 500 });
  }
}
