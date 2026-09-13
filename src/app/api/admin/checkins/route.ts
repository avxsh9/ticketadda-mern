import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET check-in analytics and complete audit history
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('eventId');
    const status = searchParams.get('status');

    const checkInWhere: any = {};
    if (status && status !== 'ALL') {
      checkInWhere.status = status;
    }
    if (eventId && eventId !== 'ALL') {
      checkInWhere.ticket = { order: { eventId } };
    }

    const [
      totalTickets,
      checkedInTickets,
      checkInsList,
      duplicateAttempts,
      invalidAttempts,
    ] = await Promise.all([
      prisma.ticket.count({
        where: eventId && eventId !== 'ALL' ? { order: { eventId } } : undefined,
      }),
      prisma.ticket.count({
        where: {
          status: 'USED',
          ...(eventId && eventId !== 'ALL' ? { order: { eventId } } : {}),
        },
      }),
      prisma.checkIn.findMany({
        where: checkInWhere,
        include: {
          ticket: {
            include: {
              order: { select: { event: { select: { title: true, slug: true } } } },
              ticketType: { select: { name: true, category: true } },
            },
          },
          scannedByUser: { select: { id: true, name: true, email: true } },
        },
        orderBy: { scannedAt: 'desc' },
        take: 150,
      }),
      prisma.checkIn.count({
        where: {
          status: 'ALREADY_CHECKED_IN',
          ...(eventId && eventId !== 'ALL' ? { ticket: { order: { eventId } } } : {}),
        },
      }),
      prisma.checkIn.count({
        where: {
          status: 'INVALID',
          ...(eventId && eventId !== 'ALL' ? { ticket: { order: { eventId } } } : {}),
        },
      }),
    ]);

    return NextResponse.json({
      metrics: {
        totalTickets,
        checkedInCount: checkedInTickets,
        remainingCount: Math.max(0, totalTickets - checkedInTickets),
        duplicateAttemptsCount: duplicateAttempts,
        invalidScansCount: invalidAttempts,
      },
      checkIns: checkInsList,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST manual check-in or reversal by admin
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { action, ticketCode, gateName = 'Admin VIP Desk', reason = 'Admin manual action' } = body;

    if (!ticketCode) {
      return NextResponse.json({ error: 'Ticket code is required' }, { status: 400 });
    }

    const cleanCode = ticketCode.trim().toUpperCase();
    const ticket = await prisma.ticket.findUnique({
      where: { ticketCode: cleanCode },
      include: { order: { include: { event: true } }, ticketType: true },
    });

    if (!ticket) {
      return NextResponse.json({ error: `Ticket "${cleanCode}" not found in database.` }, { status: 404 });
    }

    // 1. MANUAL CHECK-IN OVERRIDE
    if (action === 'MANUAL_CHECKIN') {
      if (ticket.status === 'USED') {
        return NextResponse.json(
          { error: `Pass ${ticket.ticketCode} is already marked as USED.` },
          { status: 400 }
        );
      }
      if (ticket.status !== 'VALID') {
        return NextResponse.json(
          { error: `Cannot check in pass with status ${ticket.status}.` },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.ticket.update({
          where: { id: ticket.id },
          data: { status: 'USED' },
        }),
        prisma.checkIn.create({
          data: {
            ticketId: ticket.id,
            scannedByUserId: currentUser.userId,
            gateName,
            status: 'SUCCESS',
            failureReason: `Manual override by Admin: ${reason}`,
          },
        }),
      ]);

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'MANUAL_CHECKIN_SUCCESS',
        resourceType: 'TICKET',
        resourceId: ticket.id,
        beforeValue: { status: ticket.status },
        afterValue: { status: 'USED', gateName, reason },
      });

      return NextResponse.json({
        success: true,
        message: `Pass ${ticket.ticketCode} for ${ticket.attendeeName} successfully checked in.`,
      });
    }

    // 2. REVERSE CHECK-IN (Reset to VALID)
    if (action === 'REVERSE_CHECKIN') {
      if (ticket.status !== 'USED') {
        return NextResponse.json(
          { error: `Pass ${ticket.ticketCode} is currently "${ticket.status}", not USED. Cannot reverse.` },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.ticket.update({
          where: { id: ticket.id },
          data: { status: 'VALID' },
        }),
        prisma.checkIn.create({
          data: {
            ticketId: ticket.id,
            scannedByUserId: currentUser.userId,
            gateName,
            status: 'REVERSED',
            failureReason: `Check-in reversed by Admin: ${reason}`,
          },
        }),
      ]);

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'CHECKIN_REVERSED',
        resourceType: 'TICKET',
        resourceId: ticket.id,
        beforeValue: { status: 'USED' },
        afterValue: { status: 'VALID', reason },
      });

      return NextResponse.json({
        success: true,
        message: `Pass ${ticket.ticketCode} status restored to VALID. Attendee can be re-scanned.`,
      });
    }

    return NextResponse.json({ error: 'Invalid check-in action' }, { status: 400 });
  } catch (error: any) {
    console.error('Check-in manual action error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
