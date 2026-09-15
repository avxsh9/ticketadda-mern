/**
 * GET /api/orders/by-id?orderId=xxx
 *
 * Fetches a single order with its tickets for display on the My Tickets page.
 * Used by guest users (no account) who just completed a payment.
 *
 * Security:
 * - Only returns PAID orders (no sensitive data for pending/failed orders)
 * - Does not require authentication (orderId is the access token for guests)
 * - Strips sensitive payment details from response
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-server';
import { generateTicketSignature, generateQrDataUrl } from '@/lib/qr';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    // Check if user is authenticated — they can access any of their own orders
    const sessionUser = await getCurrentUser();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            bannerUrl: true,
            startDate: true,
            city: true,
            venue: {
              select: {
                id: true,
                name: true,
                address: true,
                city: true,
                googleMapsUrl: true,
              },
            },
          },
        },
        tickets: {
          select: {
            id: true,
            ticketCode: true,
            attendeeName: true,
            attendeeEmail: true,
            attendeePhone: true,
            qrData: true,
            qrSignature: true,
            status: true,
            issuedAt: true,
            ticketType: {
              select: { id: true, name: true, category: true, priceInPaise: true },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Security: only return the order if:
    // 1. The order is PAID (so guests can only see completed orders)
    // 2. OR the requesting user is the owner
    const isOwner = sessionUser && order.userId === sessionUser.userId;
    if (!isOwner && order.status !== 'PAID') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Enrich tickets with verified QR codes
    const ticketsWithQr = await Promise.all(
      order.tickets.map(async (t) => {
        let qrDataUrl = '';
        if (t.qrData && t.qrData.startsWith('data:image/')) {
          qrDataUrl = t.qrData;
        } else {
          const signature = t.qrSignature || generateTicketSignature(t.ticketCode, order.eventId);
          const qrPayload = {
            tId: t.id,
            code: t.ticketCode,
            eId: order.eventId,
            type: t.ticketType?.name || 'General Pass',
            holder: t.attendeeName,
            sig: signature,
          };
          qrDataUrl = await generateQrDataUrl(qrPayload);
          prisma.ticket
            .update({
              where: { id: t.id },
              data: { qrData: qrDataUrl, qrSignature: signature },
            })
            .catch(() => {});
        }

        return {
          ...t,
          priceInPaise: t.ticketType?.priceInPaise || 0,
          qrDataUrl,
        };
      })
    );

    // Return safe subset of order data with verified QR tickets
    return NextResponse.json({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        totalAmountInPaise: order.totalAmountInPaise,
        currency: order.currency,
        status: order.status,
        paidAt: order.paidAt,
        createdAt: order.createdAt,
        event: order.event,
        tickets: ticketsWithQr,
      },
    });
  } catch (error: any) {
    console.error('[Orders/by-id] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
