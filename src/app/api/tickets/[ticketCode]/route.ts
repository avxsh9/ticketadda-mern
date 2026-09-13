import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateTicketSignature, generateQrDataUrl, TicketQRPayload } from '@/lib/qr';

export async function GET(
  req: Request,
  context: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await context.params;

    const ticket = await prisma.ticket.findUnique({
      where: { ticketCode },
      include: {
        ticketType: true,
        order: {
          include: {
            event: {
              include: {
                venue: true,
                organizer: true,
              },
            },
          },
        },
        checkIns: {
          orderBy: { scannedAt: 'desc' },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    // Ensure HMAC-SHA256 signature is present and unique
    const qrSignature = ticket.qrSignature || generateTicketSignature(ticket.ticketCode, ticket.order.eventId);

    // Build the guaranteed canonical unique QR payload
    const qrPayload: TicketQRPayload = {
      tId: ticket.id,
      code: ticket.ticketCode,
      eId: ticket.order.eventId,
      type: ticket.ticketType.name,
      holder: ticket.attendeeName,
      sig: qrSignature,
    };

    // Generate high-resolution base64 PNG QR code
    let qrCodeDataUrl = '';
    if (ticket.qrData && ticket.qrData.startsWith('data:image/')) {
      qrCodeDataUrl = ticket.qrData;
    } else {
      qrCodeDataUrl = await generateQrDataUrl(qrPayload);
      // Persist to database so subsequent reads are instantaneous
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          qrData: qrCodeDataUrl,
          qrSignature,
        },
      }).catch((err) => console.error('Failed to cache QR code in DB:', err));
    }

    return NextResponse.json({
      ticket: {
        ...ticket,
        qrCodeDataUrl,
        qrSignature,
        qrPayload,
      },
    });
  } catch (error: any) {
    console.error('Ticket fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
