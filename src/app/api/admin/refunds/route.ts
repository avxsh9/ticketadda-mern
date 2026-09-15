import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';
import { createCashfreeRefund } from '@/lib/cashfree';
import { sendRefundEmail } from '@/lib/email';


// GET all refund requests and historical records
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }

    const refunds = await prisma.refund.findMany({
      where,
      include: {
        order: {
          include: {
            event: { select: { title: true, slug: true } },
            orderItems: { include: { ticketType: true } },
            payments: {
              select: {
                id: true,
                gateway: true,
                gatewayOrderId: true,
                gatewayPaymentId: true,
                amountInPaise: true,
                currency: true,
                status: true,
                method: true,
                verifiedAt: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        },
        payment: true,
        initiatedByUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ refunds });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create a new refund request
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { orderId, amountInPaise, reason, notes } = body;

    if (!orderId || !reason) {
      return NextResponse.json({ error: 'Order ID and reason are required' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    if (!['PAID', 'REFUNDED'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Refunds can only be initiated for PAID orders' },
        { status: 400 }
      );
    }

    // Check if there's already a PENDING/APPROVED/INITIATED refund
    const existingActiveRefund = await prisma.refund.findFirst({
      where: { orderId, status: { in: ['PENDING', 'APPROVED', 'INITIATED'] } },
    });
    if (existingActiveRefund) {
      return NextResponse.json(
        { error: 'An active refund already exists for this order' },
        { status: 409 }
      );
    }

    const refundAmount = amountInPaise ? parseInt(String(amountInPaise), 10) : order.totalAmountInPaise;
    const successfulPayment = order.payments.find((p) => p.status === 'SUCCESS');

    const refund = await prisma.refund.create({
      data: {
        orderId,
        paymentId: successfulPayment?.id || null,
        amountInPaise: refundAmount,
        reason,
        notes: notes || null,
        status: 'PENDING',
        initiatedByUserId: currentUser.userId,
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'REFUND_REQUESTED',
      resourceType: 'REFUND',
      resourceId: refund.id,
      afterValue: { orderId, amountInPaise: refundAmount, reason },
    });

    // Notify customer via Hostinger email (non-blocking)
    sendRefundEmail(refund.id, 'INITIATED').catch((err) =>
      console.error('[Refund Email] Dispatch error:', err)
    );

    return NextResponse.json({ success: true, refund });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update refund workflow state
// PENDING → APPROVED → INITIATED (triggers Cashfree API) → PROCESSED (confirmed by webhook) | REJECTED | FAILED
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, notes, gatewayRefundId } = body;

    if (!id || !status) {
      return NextResponse.json({ error: 'Refund ID and new status are required' }, { status: 400 });
    }

    const existing = await prisma.refund.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            orderItems: true,
            tickets: true,
            payments: true,
          },
        },
      },
    });

    if (!existing) return NextResponse.json({ error: 'Refund record not found' }, { status: 404 });

    // =========================================================================
    // INITIATED: Trigger real Cashfree refund via API
    // =========================================================================
    if (status === 'INITIATED') {
      const cashfreePayment = existing.order.payments.find(
        (p) => p.gateway === 'CASHFREE' && p.status === 'SUCCESS'
      );

      if (!cashfreePayment?.gatewayOrderId) {
        return NextResponse.json(
          { error: 'No successful Cashfree payment found for this order. Cannot initiate refund.' },
          { status: 400 }
        );
      }

      let cfRefundResponse: any;
      let cfRefundId: string | undefined;

      try {
        cfRefundResponse = await createCashfreeRefund({
          orderId: existing.orderId,
          refundAmountInPaise: existing.amountInPaise,
          refundId: `rfnd_${id.slice(-8)}_${Date.now()}`,
          reason: existing.reason,
        });

        cfRefundId =
          cfRefundResponse?.refund_id ||
            cfRefundResponse?.cf_refund_id
            ? String(cfRefundResponse.cf_refund_id || cfRefundResponse.refund_id)
            : undefined;

        console.log(
          `[Admin Refund] Cashfree refund initiated for order ${existing.orderId}: ${cfRefundId}`
        );
      } catch (cfErr: any) {
        console.error('[Admin Refund] Cashfree refund API error:', cfErr);
        await prisma.refund.update({
          where: { id },
          data: {
            status: 'FAILED',
            notes: `Cashfree API error: ${cfErr.message}`,
          },
        });
        return NextResponse.json(
          { error: `Cashfree refund failed: ${cfErr.message}` },
          { status: 500 }
        );
      }

      const updated = await prisma.refund.update({
        where: { id },
        data: {
          status: 'INITIATED',
          gatewayRefundId: cfRefundId || undefined,
          notes: notes !== undefined ? notes : existing.notes,
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'REFUND_INITIATED_CASHFREE',
        resourceType: 'REFUND',
        resourceId: id,
        payload: { cfRefundId, orderGatewayId: cashfreePayment.gatewayOrderId },
      });

      return NextResponse.json({
        success: true,
        message: 'Refund initiated with Cashfree. Status will update when Cashfree confirms.',
        refund: updated,
      });
    }

    // =========================================================================
    // PROCESSED (manual fallback — should normally come via webhook)
    // =========================================================================
    const updated = await prisma.$transaction(async (tx) => {
      if (status === 'PROCESSED') {
        await tx.ticket.updateMany({
          where: { orderId: existing.orderId },
          data: { status: 'REFUNDED' },
        });

        for (const item of existing.order.orderItems) {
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

        await tx.order.update({
          where: { id: existing.orderId },
          data: { status: 'REFUNDED' },
        });
      }

      return await tx.refund.update({
        where: { id },
        data: {
          status,
          notes: notes !== undefined ? notes : existing.notes,
          gatewayRefundId: gatewayRefundId || existing.gatewayRefundId || undefined,
          processedAt: status === 'PROCESSED' ? new Date() : existing.processedAt,
        },
      });
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: `REFUND_STATUS_${status}`,
      resourceType: 'REFUND',
      resourceId: id,
      beforeValue: { status: existing.status },
      afterValue: { status, notes, gatewayRefundId: updated.gatewayRefundId },
    });

    return NextResponse.json({
      success: true,
      message: `Refund status updated to ${status}.`,
      refund: updated,
    });
  } catch (error: any) {
    console.error('Error in refund status transition:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}


