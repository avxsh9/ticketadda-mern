import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-server';
import { sendOrderConfirmationEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const { orderId } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, userId: true, customerEmail: true, status: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.status !== 'PAID') {
      return NextResponse.json(
        { error: 'Cannot send tickets for an unpaid or expired order' },
        { status: 400 }
      );
    }

    // Permission check:
    // - Authenticated users must be the order owner OR admin/staff
    // - Guest users (no session) can resend ONLY if the order is PAID
    //   (orderId itself serves as the access token for guest flows)
    const user = await getCurrentUser();

    if (user) {
      // Authenticated — check ownership
      const isOwner =
        (order.userId && order.userId === user.userId) ||
        (order.customerEmail &&
          user.email &&
          order.customerEmail.toLowerCase() === user.email.toLowerCase());
      const isStaff = ['ADMIN', 'SUPER_ADMIN', 'ORGANIZER'].includes(user.role);

      if (!isOwner && !isStaff) {
        return NextResponse.json(
          { error: 'Unauthorized to resend this order confirmation' },
          { status: 403 }
        );
      }
    }
    // Guest (no auth) → allowed because PAID order + orderId knowledge = verified purchase

    const sent = await sendOrderConfirmationEmail(order.id);
    if (!sent) {
      return NextResponse.json({ error: 'Failed to send confirmation email' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Pass confirmation email resent to ${order.customerEmail}`,
    });
  } catch (error: any) {
    console.error('Resend email error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
