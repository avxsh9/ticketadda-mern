import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateQrDataUrl, generateTicketSignature } from '@/lib/qr';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { query } = body;

    if (!query || typeof query !== 'string' || query.trim().length < 3) {
      return NextResponse.json(
        { error: 'Please enter a valid Order Number (e.g. TA-2026-...) or 10-digit Mobile Number.' },
        { status: 400 }
      );
    }

    const cleanQuery = query.trim();

    // Find orders matching orderNumber, customerPhone, or customerEmail
    const orders = await prisma.order.findMany({
      where: {
        status: 'PAID',
        OR: [
          { orderNumber: { equals: cleanQuery } },
          { customerPhone: { contains: cleanQuery.replace(/[^\d]/g, '') } },
          { customerEmail: { equals: cleanQuery.toLowerCase() } },
        ],
      },
      include: {
        event: {
          include: {
            venue: true,
          },
        },
        tickets: {
          include: {
            ticketType: true,
            checkIns: {
              orderBy: { scannedAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        { error: `No paid bookings found matching "${cleanQuery}". Please check your order reference or mobile number.` },
        { status: 404 }
      );
    }

    // Attach QR code data URLs to tickets
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const ticketsWithQr = await Promise.all(
          order.tickets.map(async (t) => {
            const signature = generateTicketSignature(t.ticketCode, order.eventId);
            const qrPayload = {
              tId: t.id,
              code: t.ticketCode,
              eId: order.eventId,
              type: t.ticketType?.name || 'General Pass',
              holder: t.attendeeName,
              sig: signature,
            };
            const qrDataUrl = await generateQrDataUrl(qrPayload);

            return {
              id: t.id,
              ticketCode: t.ticketCode,
              attendeeName: t.attendeeName,
              attendeePhone: t.attendeePhone,
              status: t.status,
              priceInPaise: t.ticketType?.priceInPaise || 0,
              ticketType: t.ticketType,
              qrDataUrl,
              checkIns: t.checkIns,
            };
          })
        );

        return {
          id: order.id,
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          customerPhone: order.customerPhone,
          totalAmountInPaise: order.totalAmountInPaise,
          createdAt: order.createdAt,
          event: order.event,
          tickets: ticketsWithQr,
        };
      })
    );

    return NextResponse.json({
      success: true,
      orders: enrichedOrders,
    });
  } catch (error: any) {
    console.error('[Order Lookup] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to lookup order tickets.' },
      { status: 500 }
    );
  }
}
