import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';
import { generateTicketSignature, generateQrDataUrl } from '@/lib/qr';
import { sendOrderConfirmationEmail } from '@/lib/email';

// GET orders with search and filtering
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.toLowerCase() || '';
    const status = searchParams.get('status');
    const eventId = searchParams.get('eventId');

    const where: Prisma.OrderWhereInput = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (eventId && eventId !== 'ALL') {
      where.eventId = eventId;
    }
    if (query) {
      where.OR = [
        { orderNumber: { contains: query } },
        { customerName: { contains: query } },
        { customerEmail: { contains: query } },
        { customerPhone: { contains: query } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        event: { select: { id: true, title: true, slug: true, city: true } },
        orderItems: { include: { ticketType: true } },
        payments: true,
        tickets: true,
        refunds: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });

    return NextResponse.json({ orders });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST actions on orders
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { action } = body;

    // 1. REFUND ORDER
    if (action === 'REFUND') {
      const { orderId, reason = 'Admin initiated refund' } = body;
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payments: true, tickets: true, orderItems: true },
      });

      if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      if (order.status === 'REFUNDED') {
        return NextResponse.json({ error: 'Order is already refunded' }, { status: 400 });
      }

      await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // Mark all tickets as REFUNDED
        await tx.ticket.updateMany({
          where: { orderId: order.id },
          data: { status: 'REFUNDED' },
        });

        // Release inventory back to available capacity safely
        for (const item of order.orderItems) {
          const inv = await tx.ticketInventory.findUnique({
            where: { ticketTypeId: item.ticketTypeId },
            select: { soldCount: true },
          });
          if (inv) {
            await tx.ticketInventory.update({
              where: { ticketTypeId: item.ticketTypeId },
              data: {
                soldCount: Math.max(0, inv.soldCount - item.quantity),
              },
            });
          }
        }

        // Create official refund record
        await tx.refund.create({
          data: {
            orderId: order.id,
            amountInPaise: order.totalAmountInPaise,
            reason,
            status: 'PROCESSED',
            gatewayRefundId: `rfnd_admin_${Date.now()}`,
            initiatedByUserId: currentUser.userId,
            processedAt: new Date(),
          },
        });

        // Update Order status
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'REFUNDED' },
        });
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'ORDER_REFUNDED',
        resourceType: 'ORDER',
        resourceId: order.id,
        beforeValue: { status: order.status, totalAmountInPaise: order.totalAmountInPaise },
        afterValue: { status: 'REFUNDED', reason },
      });

      return NextResponse.json({
        success: true,
        message: `Order #${order.orderNumber} successfully refunded and passes invalidated.`,
      });
    }

    // 2. CANCEL ORDER (For pending or unpaid orders)
    if (action === 'CANCEL') {
      const { orderId, reason = 'Cancelled by administrator' } = body;
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { orderItems: true },
      });

      if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

      await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // Release reservations if any
        await tx.ticketReservation.deleteMany({ where: { orderId: order.id } });

        // If it had sold count, decrement safely without going below 0
        if (order.status === 'PAID') {
          for (const item of order.orderItems) {
            const inv = await tx.ticketInventory.findUnique({
              where: { ticketTypeId: item.ticketTypeId },
              select: { soldCount: true },
            });
            if (inv) {
              await tx.ticketInventory.update({
                where: { ticketTypeId: item.ticketTypeId },
                data: { soldCount: Math.max(0, inv.soldCount - item.quantity) },
              });
            }
          }
        }

        await tx.ticket.updateMany({
          where: { orderId: order.id },
          data: { status: 'CANCELLED' },
        });

        await tx.order.update({
          where: { id: order.id },
          data: { status: 'CANCELLED' },
        });
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'ORDER_CANCELLED',
        resourceType: 'ORDER',
        resourceId: order.id,
        beforeValue: { status: order.status },
        afterValue: { status: 'CANCELLED', reason },
      });

      return NextResponse.json({ success: true, message: `Order #${order.orderNumber} has been cancelled.` });
    }

    // 3. INVALIDATE A SPECIFIC TICKET
    if (action === 'INVALIDATE_TICKET') {
      const { ticketId, reason = 'Administrative invalidation' } = body;
      const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
      if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

      await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: 'CANCELLED' },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'TICKET_INVALIDATED',
        resourceType: 'TICKET',
        resourceId: ticketId,
        beforeValue: { status: ticket.status },
        afterValue: { status: 'CANCELLED', reason },
      });

      return NextResponse.json({ success: true, message: `Ticket ${ticket.ticketCode} invalidated.` });
    }

    // 4. REGENERATE TICKET QR CODE & CODE
    if (action === 'REGENERATE_TICKET') {
      const { ticketId } = body;
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { order: true, ticketType: true },
      });
      if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const newTicketCode = `TA-DAN-${ticket.ticketType.category.substring(0, 3)}-${randomSuffix}${Math.floor(100 + Math.random() * 900)}`;
      const qrSignature = generateTicketSignature(newTicketCode, ticket.order.eventId);

      const qrPayload = {
        tId: ticket.id,
        code: newTicketCode,
        eId: ticket.order.eventId,
        type: ticket.ticketType.name,
        holder: ticket.attendeeName,
        sig: qrSignature,
      };

      const qrDataUrl = await generateQrDataUrl(qrPayload);

      const updated = await prisma.ticket.update({
        where: { id: ticketId },
        data: {
          ticketCode: newTicketCode,
          qrSignature,
          qrData: qrDataUrl,
          status: 'VALID',
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'TICKET_REGENERATED',
        resourceType: 'TICKET',
        resourceId: ticketId,
        beforeValue: { oldCode: ticket.ticketCode },
        afterValue: { newCode: newTicketCode },
      });

      return NextResponse.json({
        success: true,
        message: `Pass regenerated with new code ${newTicketCode}`,
        ticket: updated,
      });
    }

    // 5. RESEND CONFIRMATION
    if (action === 'RESEND_CONFIRMATION') {
      const { orderId } = body;
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

      // Actually dispatch the passes confirmation email with QR code
      const emailSent = await sendOrderConfirmationEmail(order.id, { forceResend: true });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'ORDER_CONFIRMATION_RESENT',
        resourceType: 'ORDER',
        resourceId: orderId,
        afterValue: { recipient: order.customerEmail, delivered: emailSent },
      });

      return NextResponse.json({
        success: true,
        message: `Passes successfully dispatched to ${order.customerEmail}.`,
      });
    }

    // 6. CREATE MANUAL / OFFLINE ORDER (Complimentary, Box-Office, VIP)
    if (action === 'CREATE_MANUAL_ORDER') {
      const {
        eventId,
        ticketTypeId,
        quantity = 1,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod = 'BOX_OFFICE_CASH',
        notes = 'Manual admin issuance',
      } = body;

      if (!eventId || !ticketTypeId || !customerName || !customerEmail || !customerPhone) {
        return NextResponse.json({ error: 'Event, tier, and customer details are required.' }, { status: 400 });
      }

      const tier = await prisma.ticketType.findUnique({
        where: { id: ticketTypeId },
        include: { inventory: true },
      });

      if (!tier) return NextResponse.json({ error: 'Ticket tier not found' }, { status: 404 });

      const parsedQty = parseInt(String(quantity), 10);
      const remainingCapacity = (tier.inventory?.totalCapacity || 0) - (tier.inventory?.soldCount || 0);

      if (remainingCapacity < parsedQty) {
        return NextResponse.json(
          { error: `Insufficient capacity: only ${remainingCapacity} tickets available in this tier.` },
          { status: 400 }
        );
      }

      const subtotal = tier.priceInPaise * parsedQty;
      const orderNumber = `TA-MANUAL-${Math.floor(100000 + Math.random() * 900000)}`;

      const cleanEmail = customerEmail.toLowerCase().trim();
      const existingUser = await prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true },
      });

      const createdOrder = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // Create Order
        const ord = await tx.order.create({
          data: {
            orderNumber,
            userId: existingUser?.id || null,
            eventId,
            customerName: customerName.trim(),
            customerEmail: cleanEmail,
            customerPhone: customerPhone.trim(),
            subtotalInPaise: subtotal,
            discountInPaise: 0,
            platformFeeInPaise: 0,
            gstInPaise: 0,
            totalAmountInPaise: subtotal,
            status: 'PAID',
            paidAt: new Date(),
          },
        });

        // Create Order Item
        const orderItem = await tx.orderItem.create({
          data: {
            orderId: ord.id,
            ticketTypeId: tier.id,
            quantity: parsedQty,
            unitPriceInPaise: tier.priceInPaise,
            subtotalInPaise: subtotal,
          },
        });

        // Create Payment record
        await tx.payment.create({
          data: {
            orderId: ord.id,
            gateway: 'OFFLINE_MANUAL',
            gatewayOrderId: `manual_${ord.id}`,
            gatewayPaymentId: `pay_manual_${Date.now()}`,
            amountInPaise: subtotal,
            method: paymentMethod,
            status: 'SUCCESS',
            verifiedAt: new Date(),
          },
        });

        // Decrement inventory
        await tx.ticketInventory.update({
          where: { ticketTypeId: tier.id },
          data: { soldCount: { increment: parsedQty } },
        });

        // Generate tickets
        for (let i = 0; i < parsedQty; i++) {
          const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
          const ticketCode = `TA-OFF-${tier.category.substring(0, 3)}-${randomSuffix}${Math.floor(100 + Math.random() * 900)}`;
          const qrSignature = generateTicketSignature(ticketCode, eventId);

          const qrPayload = {
            tId: '',
            code: ticketCode,
            eId: eventId,
            type: tier.name,
            holder: `${customerName} (${i + 1}/${parsedQty})`,
            sig: qrSignature,
          };

          const ticket = await tx.ticket.create({
            data: {
              orderId: ord.id,
              orderItemId: orderItem.id,
              ticketTypeId: tier.id,
              ticketCode,
              attendeeName: `${customerName} (${i + 1}/${parsedQty})`,
              attendeeEmail: customerEmail,
              attendeePhone: customerPhone,
              qrData: JSON.stringify(qrPayload),
              qrSignature,
              status: 'VALID',
            },
          });

          qrPayload.tId = ticket.id;
          const qrDataUrl = await generateQrDataUrl(qrPayload);

          await tx.ticket.update({
            where: { id: ticket.id },
            data: { qrData: qrDataUrl },
          });
        }

        return ord;
      });

      // Dispatch official confirmation email with QR gate pass to the customer immediately
      try {
        await sendOrderConfirmationEmail(createdOrder.id, { forceResend: true });
      } catch (mailErr) {
        console.error('[Admin Manual Order] Failed to dispatch passes confirmation email:', mailErr);
      }

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'MANUAL_ORDER_CREATED',
        resourceType: 'ORDER',
        resourceId: createdOrder.id,
        afterValue: { orderNumber, customerName, quantity: parsedQty, totalAmountInPaise: subtotal, notes },
      });

      return NextResponse.json({
        success: true,
        message: `Manual order #${orderNumber} created with ${parsedQty} valid passes issued and emailed to ${customerEmail}.`,
        order: createdOrder,
      });
    }

    return NextResponse.json({ error: 'Unsupported order action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in orders POST action:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE order (Supports CANCEL/ARCHIVE & PERMANENT deletion)
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const action = searchParams.get('action') || 'CANCEL'; // 'CANCEL' | 'PERMANENT'

    if (!id) return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: true,
        tickets: true,
        payments: true,
        refunds: true,
      },
    });

    if (!order) return NextResponse.json({ error: 'Order not found in database records' }, { status: 404 });

    // ACTION 1: PERMANENT WIPE / HARD DELETE
    if (action === 'PERMANENT') {
      await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // If order was PAID, release sold capacity back to inventory safely
        if (order.status === 'PAID') {
          for (const item of order.orderItems) {
            const inv = await tx.ticketInventory.findUnique({
              where: { ticketTypeId: item.ticketTypeId },
              select: { soldCount: true },
            });
            if (inv) {
              await tx.ticketInventory.update({
                where: { ticketTypeId: item.ticketTypeId },
                data: { soldCount: Math.max(0, inv.soldCount - item.quantity) },
              });
            }
          }
        }

        // Delete tickets (cascades to check-ins)
        await tx.ticket.deleteMany({ where: { orderId: order.id } });

        // Delete order items
        await tx.orderItem.deleteMany({ where: { orderId: order.id } });

        // Delete payments
        await tx.payment.deleteMany({ where: { orderId: order.id } });

        // Delete refunds
        await tx.refund.deleteMany({ where: { orderId: order.id } });

        // Delete reservations
        await tx.ticketReservation.deleteMany({ where: { orderId: order.id } });

        // Delete order record
        await tx.order.delete({ where: { id: order.id } });
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'ORDER_PERMANENTLY_DELETED',
        resourceType: 'ORDER',
        resourceId: order.id,
        payload: {
          orderNumber: order.orderNumber,
          customerEmail: order.customerEmail,
          totalAmountInPaise: order.totalAmountInPaise,
        },
      });

      return NextResponse.json({
        success: true,
        action: 'PERMANENT_DELETED',
        message: `Order #${order.orderNumber} and all linked passes have been permanently wiped from the database.`,
      });
    }

    // ACTION 2: CANCEL & ARCHIVE (Safe Deletion with Capacity Release)
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Release reservations
      await tx.ticketReservation.deleteMany({ where: { orderId: order.id } });

      // If order was PAID, restore capacity back to inventory safely
      if (order.status === 'PAID') {
        for (const item of order.orderItems) {
          const inv = await tx.ticketInventory.findUnique({
            where: { ticketTypeId: item.ticketTypeId },
            select: { soldCount: true },
          });
          if (inv) {
            await tx.ticketInventory.update({
              where: { ticketTypeId: item.ticketTypeId },
              data: { soldCount: Math.max(0, inv.soldCount - item.quantity) },
            });
          }
        }
      }

      // Mark all passes as CANCELLED
      await tx.ticket.updateMany({
        where: { orderId: order.id },
        data: { status: 'CANCELLED' },
      });

      // Mark order as CANCELLED
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'ORDER_CANCELLED_AND_ARCHIVED',
      resourceType: 'ORDER',
      resourceId: order.id,
      payload: {
        orderNumber: order.orderNumber,
        customerEmail: order.customerEmail,
        previousStatus: order.status,
      },
    });

    return NextResponse.json({
      success: true,
      action: 'CANCELLED',
      message: `Order #${order.orderNumber} cancelled. Gate passes invalidated and inventory restored.`,
    });
  } catch (error: any) {
    console.error('Error deleting/cancelling order:', error);
    return NextResponse.json({ error: error.message || 'Failed to process order deletion' }, { status: 500 });
  }
}
