import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-server';
import { prisma } from '@/lib/prisma';
import { generateTicketSignature, generateQrDataUrl } from '@/lib/qr';

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        avatarUrl: true,
        isEmailVerified: true,
        isPhoneVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ user: null });
    }

    const cleanEmail = user.email ? user.email.toLowerCase().trim() : null;

    // 1. Automatically link any unlinked orders made with this email address
    if (cleanEmail) {
      await prisma.order.updateMany({
        where: {
          customerEmail: cleanEmail,
          userId: null,
        },
        data: {
          userId: user.id,
        },
      });
    }

    // 2. Fetch all orders matching this user ID OR email address
    const rawOrders = await prisma.order.findMany({
      where: {
        OR: [
          { userId: user.id },
          ...(cleanEmail ? [{ customerEmail: cleanEmail }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            bannerUrl: true,
            posterUrl: true,
            startDate: true,
            endDate: true,
            venue: {
              select: {
                name: true,
                city: true,
                address: true,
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
              select: {
                id: true,
                name: true,
                priceInPaise: true,
                category: true,
              },
            },
            checkIns: {
              select: {
                id: true,
                status: true,
                scannedAt: true,
              },
            },
          },
        },
      },
    });

    // 3. Guarantee high-resolution base64 QR codes and full pass metadata
    const enrichedOrders = await Promise.all(
      rawOrders.map(async (ord) => {
        const ticketsWithQr = await Promise.all(
          ord.tickets.map(async (t) => {
            let qrDataUrl = '';
            if (t.qrData && t.qrData.startsWith('data:image/')) {
              qrDataUrl = t.qrData;
            } else {
              const signature = t.qrSignature || generateTicketSignature(t.ticketCode, ord.eventId);
              const qrPayload = {
                tId: t.id,
                code: t.ticketCode,
                eId: ord.eventId,
                type: t.ticketType?.name || 'General Pass',
                holder: t.attendeeName,
                sig: signature,
              };
              qrDataUrl = await generateQrDataUrl(qrPayload);

              // Update in DB in background for fast subsequent loads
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

        return {
          ...ord,
          tickets: ticketsWithQr,
        };
      })
    );

    return NextResponse.json({
      user: {
        ...user,
        orders: enrichedOrders,
      },
    });
  } catch (error: any) {
    console.error('Auth /me error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
