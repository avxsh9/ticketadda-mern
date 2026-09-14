import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTicketSignature, verifyOrderSignature } from '@/lib/qr';
import { requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

export async function POST(req: Request) {
  try {
    const staffUser = await requireAuth(['GATE_STAFF', 'ORGANIZER', 'ADMIN', 'SUPER_ADMIN']);
    const body = await req.json();
    const { qrDataString, ticketCodeInput, gateName = 'Main Gate', deviceId = 'Scanner-Camera-01', currentEventId } = body;

    let ticketCode = ticketCodeInput?.trim();
    let orderNumber = '';
    let isOrderPass = false;
    let eventId = '';
    let signature = '';

    // Parse scan input (JSON payload or raw code)
    if (qrDataString) {
      try {
        const parsed = typeof qrDataString === 'string' ? JSON.parse(qrDataString) : qrDataString;
        if (parsed.type === 'ORDER_PASS' || parsed.orderNumber) {
          isOrderPass = true;
          orderNumber = parsed.orderNumber;
          eventId = parsed.eId;
          signature = parsed.sig;
        } else {
          ticketCode = parsed.code || parsed.tCode;
          eventId = parsed.eId;
          signature = parsed.sig;
        }
      } catch {
        const raw = qrDataString.trim();
        // Check if raw string is an order reference
        if (raw.startsWith('TA-ORD-') || raw.startsWith('TA-20')) {
          orderNumber = raw;
          isOrderPass = true;
        } else {
          ticketCode = raw;
        }
      }
    }

    // =========================================================================
    // BRANCH A: UNIFIED ORDER GATE PASS (Admits 1, 2, 5, 10 or all booking passes)
    // =========================================================================
    if (isOrderPass && orderNumber) {
      const order = await prisma.order.findUnique({
        where: { orderNumber },
        include: {
          event: { include: { venue: true } },
          tickets: {
            include: {
              ticketType: true,
              checkIns: { orderBy: { scannedAt: 'desc' }, take: 1 },
            },
          },
        },
      });

      if (!order) {
        return NextResponse.json({
          status: 'INVALID',
          message: `ENTRY DENIED: Booking order "${orderNumber}" not found in records.`,
        });
      }

      if (currentEventId && currentEventId !== 'ALL' && order.eventId !== currentEventId) {
        return NextResponse.json({
          status: 'WRONG_EVENT',
          message: `ENTRY DENIED: Booking pass is for "${order.event.title}", not the selected event!`,
          attendeeName: order.customerName,
          orderNumber: order.orderNumber,
          eventTitle: order.event.title,
        });
      }

      // Scanner staff permissions
      if (staffUser.role === 'GATE_STAFF') {
        const assignment = await prisma.staffAssignment.findFirst({
          where: {
            userId: staffUser.userId,
            eventId: order.eventId,
            isActive: true,
          },
        });

        if (!assignment) {
          return NextResponse.json(
            {
              status: 'UNAUTHORIZED_SCANNER',
              message: `ENTRY DENIED: Scanner staff is not authorized for "${order.event.title}".`,
            },
            { status: 403 }
          );
        }
      }

      // Cryptographic signature validation for Order QR
      if (signature && eventId) {
        const isValid = verifyOrderSignature(orderNumber, eventId, signature);
        if (!isValid) {
          return NextResponse.json({
            status: 'COUNTERFEIT',
            message: 'CRITICAL SECURITY ALERT: Master QR cryptographic signature mismatch! Counterfeit booking pass.',
            orderNumber: order.orderNumber,
          });
        }
      }

      if (order.status === 'CANCELLED' || order.status === 'REFUNDED') {
        return NextResponse.json({
          status: 'CANCELLED_TICKET',
          message: `ENTRY DENIED: Order was ${order.status}. Admission prohibited.`,
          attendeeName: order.customerName,
          orderNumber: order.orderNumber,
        });
      }

      const totalTickets = order.tickets.length;
      const validTickets = order.tickets.filter((t) => t.status === 'VALID');
      const usedTickets = order.tickets.filter((t) => t.status === 'USED');

      // Check if already checked in
      if (validTickets.length === 0 && usedTickets.length > 0) {
        const lastScan = usedTickets[0]?.checkIns[0];
        const scannedTime = lastScan ? new Date(lastScan.scannedAt).toLocaleTimeString('en-IN') : 'Earlier';
        const scannedGate = lastScan ? lastScan.gateName : gateName;

        return NextResponse.json({
          status: 'ALREADY_CHECKED_IN',
          message: `ENTRY DENIED: All ${totalTickets} passes in this booking were ALREADY CHECKED IN at ${scannedTime} (${scannedGate}).`,
          attendeeName: order.customerName,
          ticketCode: order.orderNumber,
          tierName: `${totalTickets} Passes Group Admission`,
          eventTitle: order.event.title,
        });
      }

      // Atomic check-in for all valid tickets in this booking
      const checkInResult = await prisma.$transaction(async (tx) => {
        // Mark all valid tickets as USED
        const updated = await tx.ticket.updateMany({
          where: { orderId: order.id, status: 'VALID' },
          data: { status: 'USED' },
        });

        if (updated.count === 0) return null;

        // Log check-ins
        for (const t of validTickets) {
          await tx.checkIn.create({
            data: {
              ticketId: t.id,
              scannedByUserId: staffUser.userId,
              gateName,
              deviceId,
              status: 'SUCCESS',
            },
          });
        }

        return updated.count;
      });

      if (!checkInResult) {
        return NextResponse.json({
          status: 'ALREADY_CHECKED_IN',
          message: 'ENTRY DENIED: Passes in this booking were just checked in at another turnstile!',
          attendeeName: order.customerName,
        });
      }

      await logAudit({
        userId: staffUser.userId,
        actorRole: staffUser.role,
        action: 'CHECKIN_ORDER_SUCCESS',
        resourceType: 'ORDER',
        resourceId: order.id,
        payload: { gateName, orderNumber: order.orderNumber, admittedCount: checkInResult, totalTickets },
      });

      const tierSummary = Array.from(new Set(order.tickets.map((t) => t.ticketType.name))).join(', ');

      return NextResponse.json({
        status: 'SUCCESS',
        message: `✓ ENTRY APPROVED — All ${checkInResult} Passes Admitted!`,
        attendeeName: order.customerName,
        tierName: `${checkInResult} Passes Admitted (${tierSummary})`,
        ticketCode: order.orderNumber,
        eventTitle: order.event.title,
        venueName: order.event.venue?.name,
        gateName,
        scannedAt: new Date().toISOString(),
      });
    }

    // =========================================================================
    // BRANCH B: INDIVIDUAL TICKET PASS
    // =========================================================================
    if (!ticketCode) {
      return NextResponse.json(
        { status: 'INVALID', message: 'ENTRY DENIED: Missing ticket QR code or pass data.' },
        { status: 400 }
      );
    }

    // 1. Lookup ticket in database
    const ticket = await prisma.ticket.findUnique({
      where: { ticketCode },
      include: {
        ticketType: true,
        order: {
          include: {
            event: {
              include: { venue: true },
            },
          },
        },
        checkIns: {
          orderBy: { scannedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({
        status: 'INVALID',
        message: `ENTRY DENIED: Ticket code "${ticketCode}" does not exist in Ticket Adda records.`,
      });
    }

    // 2. Event Match Verification
    if (currentEventId && currentEventId !== 'ALL' && ticket.order.eventId !== currentEventId) {
      return NextResponse.json({
        status: 'WRONG_EVENT',
        message: `ENTRY DENIED: Ticket is for "${ticket.order.event.title}", not the selected event!`,
        attendeeName: ticket.attendeeName,
        tierName: ticket.ticketType.name,
        ticketCode: ticket.ticketCode,
        eventTitle: ticket.order.event.title,
      });
    }

    // 3. Scanner Staff Permission Check
    if (staffUser.role === 'GATE_STAFF') {
      const assignment = await prisma.staffAssignment.findFirst({
        where: {
          userId: staffUser.userId,
          eventId: ticket.order.eventId,
          isActive: true,
        },
      });

      if (!assignment) {
        return NextResponse.json(
          {
            status: 'UNAUTHORIZED_SCANNER',
            message: `ENTRY DENIED: Scanner staff is not authorized for "${ticket.order.event.title}".`,
          },
          { status: 403 }
        );
      }
    }

    // 4. Cryptographic QR Signature Validation
    if (signature && eventId) {
      const isValidSig = verifyTicketSignature(ticketCode, eventId, signature);
      if (!isValidSig) {
        return NextResponse.json({
          status: 'COUNTERFEIT',
          message: 'CRITICAL SECURITY ALERT: QR cryptographic signature mismatch! Counterfeit pass.',
          ticketCode: ticket.ticketCode,
        });
      }
    }

    // 5. Check if Ticket is CANCELLED or REFUNDED
    if (ticket.status === 'CANCELLED' || ticket.status === 'REFUNDED') {
      return NextResponse.json({
        status: 'CANCELLED_TICKET',
        message: `ENTRY DENIED: This ticket was ${ticket.status}. Admission strictly prohibited.`,
        attendeeName: ticket.attendeeName,
        ticketCode: ticket.ticketCode,
      });
    }

    // 6. Check if Ticket is already USED
    if (ticket.status === 'USED') {
      const lastScan = ticket.checkIns[0];
      const scannedTime = lastScan ? new Date(lastScan.scannedAt).toLocaleTimeString('en-IN') : 'Earlier';
      const scannedGate = lastScan ? lastScan.gateName : 'Gate';

      // Log duplicate entry attempt
      await prisma.checkIn.create({
        data: {
          ticketId: ticket.id,
          scannedByUserId: staffUser.userId,
          gateName,
          deviceId,
          status: 'ALREADY_CHECKED_IN',
          failureReason: `Duplicate attempt. Previously checked in at ${scannedTime} (${scannedGate})`,
        },
      });

      return NextResponse.json({
        status: 'ALREADY_CHECKED_IN',
        message: `ENTRY DENIED: Ticket ALREADY USED! Checked in at ${scannedTime} at ${scannedGate}.`,
        attendeeName: ticket.attendeeName,
        tierName: ticket.ticketType.name,
        ticketCode: ticket.ticketCode,
        eventTitle: ticket.order.event.title,
      });
    }

    // 7. Atomic Concurrency Check (Prevents race conditions if 2 scanners scan simultaneously)
    const transactionResult = await prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: { id: ticket.id, status: 'VALID' },
        data: { status: 'USED' },
      });

      if (updated.count === 0) {
        return null;
      }

      const checkIn = await tx.checkIn.create({
        data: {
          ticketId: ticket.id,
          scannedByUserId: staffUser.userId,
          gateName,
          deviceId,
          status: 'SUCCESS',
        },
      });

      return checkIn;
    });

    if (!transactionResult) {
      return NextResponse.json({
        status: 'ALREADY_CHECKED_IN',
        message: 'ENTRY DENIED: Ticket was just checked in at another gate!',
        attendeeName: ticket.attendeeName,
        tierName: ticket.ticketType.name,
        ticketCode: ticket.ticketCode,
      });
    }

    // 8. Log Audit & Return Success
    await logAudit({
      userId: staffUser.userId,
      actorRole: staffUser.role,
      action: 'CHECKIN_SUCCESS',
      resourceType: 'TICKET',
      resourceId: ticket.id,
      payload: { gateName, ticketCode: ticket.ticketCode, eventId: ticket.order.eventId },
    });

    return NextResponse.json({
      status: 'SUCCESS',
      message: '✓ ENTRY APPROVED — Welcome to the Event!',
      attendeeName: ticket.attendeeName,
      tierName: ticket.ticketType.name,
      ticketCode: ticket.ticketCode,
      eventTitle: ticket.order.event.title,
      venueName: ticket.order.event.venue?.name,
      gateName,
      scannedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Scan error:', error);
    return NextResponse.json({ status: 'ERROR', message: error.message || 'Check-in server failure' }, { status: 500 });
  }
}
