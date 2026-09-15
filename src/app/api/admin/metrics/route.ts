import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cleanupExpiredReservations } from '@/lib/inventory';
import { requireAuth } from '@/lib/auth-server';

export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    await cleanupExpiredReservations();

    const { searchParams } = new URL(req.url);
    const eventIdParam = searchParams.get('eventId');

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      allPaidOrders,
      todayPaidOrders,
      totalOrdersCount,
      successfulPayments,
      failedPayments,
      refundRecords,
      totalTicketsSold,
      allInventories,
      activeEventsCount,
      upcomingEventsCount,
      totalCustomersCount,
      successfulCheckInsCount,
      eventsList,
      recentPaidOrders,
      recentCheckIns,
    ] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: 'PAID',
          ...(eventIdParam && eventIdParam !== 'ALL' ? { eventId: eventIdParam } : {}),
        },
        select: { totalAmountInPaise: true },
      }),
      prisma.order.findMany({
        where: {
          status: 'PAID',
          createdAt: { gte: todayMidnight },
          ...(eventIdParam && eventIdParam !== 'ALL' ? { eventId: eventIdParam } : {}),
        },
        select: { totalAmountInPaise: true },
      }),
      prisma.order.count({
        where: eventIdParam && eventIdParam !== 'ALL' ? { eventId: eventIdParam } : undefined,
      }),
      prisma.payment.count({
        where: {
          status: 'SUCCESS',
          ...(eventIdParam && eventIdParam !== 'ALL' ? { order: { eventId: eventIdParam } } : {}),
        },
      }),
      prisma.payment.count({
        where: {
          status: 'FAILED',
          ...(eventIdParam && eventIdParam !== 'ALL' ? { order: { eventId: eventIdParam } } : {}),
        },
      }),
      prisma.refund.findMany({
        where: eventIdParam && eventIdParam !== 'ALL' ? { order: { eventId: eventIdParam } } : undefined,
        select: { amountInPaise: true, status: true },
      }),
      prisma.ticket.count({
        where: {
          status: { in: ['VALID', 'USED'] },
          ...(eventIdParam && eventIdParam !== 'ALL' ? { order: { eventId: eventIdParam } } : {}),
        },
      }),
      prisma.ticketInventory.findMany({
        where: eventIdParam && eventIdParam !== 'ALL' ? { ticketType: { eventId: eventIdParam } } : undefined,
      }),
      prisma.event.count({ where: { status: 'PUBLISHED' } }),
      prisma.event.count({ where: { startDate: { gte: now } } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.checkIn.count({
        where: {
          status: 'SUCCESS',
          ...(eventIdParam && eventIdParam !== 'ALL' ? { ticket: { order: { eventId: eventIdParam } } } : {}),
        },
      }),
      prisma.event.findMany({
        include: {
          venue: true,
          organizer: true,
          ticketTypes: { include: { inventory: true } },
        },
        take: 10,
      }),
      prisma.order.findMany({
        where: {
          status: 'PAID',
          ...(eventIdParam && eventIdParam !== 'ALL' ? { eventId: eventIdParam } : {}),
        },
        include: {
          event: { select: { title: true, slug: true } },
          orderItems: { include: { ticketType: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.checkIn.findMany({
        where: eventIdParam && eventIdParam !== 'ALL' ? { ticket: { order: { eventId: eventIdParam } } } : undefined,
        include: {
          ticket: {
            include: {
              order: { select: { event: { select: { title: true } } } },
              ticketType: { select: { name: true } },
            },
          },
        },
        orderBy: { scannedAt: 'desc' },
        take: 8,
      }),
    ]);

    const totalRevenueInPaise = allPaidOrders.reduce(
      (sum: number, o: { totalAmountInPaise: number }) => sum + o.totalAmountInPaise,
      0
    );
    const todayRevenueInPaise = todayPaidOrders.reduce(
      (sum: number, o: { totalAmountInPaise: number }) => sum + o.totalAmountInPaise,
      0
    );
    const totalRefundedInPaise = refundRecords
      .filter((r: { status: string; amountInPaise: number }) => r.status === 'PROCESSED')
      .reduce((sum: number, r: { amountInPaise: number }) => sum + r.amountInPaise, 0);

    const totalCapacity = allInventories.reduce(
      (sum: number, inv: { totalCapacity: number }) => sum + inv.totalCapacity,
      0
    );
    const totalInventorySold = allInventories.reduce(
      (sum: number, inv: { soldCount: number }) => sum + Math.max(0, inv.soldCount),
      0
    );
    const totalRemainingCapacity = Math.max(0, totalCapacity - totalInventorySold);

    // Primary event for deep drilldown
    const primaryEvent = eventsList[0] || null;
    const tierStats = primaryEvent?.ticketTypes.map((tier: {
      id: string;
      name: string;
      priceInPaise: number;
      totalCapacity: number;
      inventory?: { totalCapacity: number; soldCount: number; reservedCount: number } | null;
    }) => {
      const cap = tier.inventory?.totalCapacity || tier.totalCapacity;
      const sold = Math.max(0, tier.inventory?.soldCount || 0);
      const reserved = Math.max(0, tier.inventory?.reservedCount || 0);
      const remaining = Math.max(0, cap - sold - reserved);
      const tierRevenueInPaise = sold * tier.priceInPaise;

      return {
        id: tier.id,
        name: tier.name,
        priceFormatted: `₹${(tier.priceInPaise / 100).toFixed(0)}`,
        capacity: cap,
        sold,
        reserved,
        remaining,
        percentSold: cap > 0 ? Math.round((sold / cap) * 100) : 0,
        revenueFormatted: `₹${(tierRevenueInPaise / 100).toLocaleString('en-IN')}`,
      };
    }) || [];

    return NextResponse.json({
      metrics: {
        totalRevenue: `₹${(totalRevenueInPaise / 100).toLocaleString('en-IN')}`,
        totalRevenueInPaise,
        todayRevenue: `₹${(todayRevenueInPaise / 100).toLocaleString('en-IN')}`,
        todayRevenueInPaise,
        totalTicketsIssued: totalTicketsSold,
        totalTicketsRemaining: totalRemainingCapacity,
        totalOrdersCount,
        successfulPaymentsCount: successfulPayments,
        failedPaymentsCount: failedPayments,
        totalRefundsCount: refundRecords.length,
        totalRefundedFormatted: `₹${(totalRefundedInPaise / 100).toLocaleString('en-IN')}`,
        activeEventsCount,
        upcomingEventsCount,
        totalCustomersCount,
        totalCheckedIn: successfulCheckInsCount,
        attendanceRate: totalTicketsSold > 0 ? Math.round((successfulCheckInsCount / totalTicketsSold) * 100) : 0,
      },
      tierStats,
      recentOrders: recentPaidOrders,
      recentCheckIns,
    });
  } catch (error: any) {
    console.error('Metrics calculation error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
