import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cleanupExpiredReservations } from '@/lib/inventory';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;

    // Trigger cleanup of any expired reservations to reflect live accurate counters
    await cleanupExpiredReservations();

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        organizer: true,
        venue: true,
        ticketTypes: {
          include: {
            inventory: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Format ticket types with real-time remaining capacities
    const formattedTicketTypes = event.ticketTypes.map((tier) => {
      const totalCapacity = tier.inventory?.totalCapacity ?? tier.totalCapacity;
      const sold = tier.inventory?.soldCount ?? 0;
      const reserved = tier.inventory?.reservedCount ?? 0;
      const remaining = Math.max(0, totalCapacity - sold - reserved);

      return {
        id: tier.id,
        name: tier.name,
        category: tier.category,
        description: tier.description,
        priceInPaise: tier.priceInPaise,
        originalPriceInPaise: tier.originalPriceInPaise,
        currency: tier.currency,
        maxPerOrder: tier.maxPerOrder,
        totalCapacity,
        remaining,
        isSoldOut: remaining === 0 || tier.status === 'SOLD_OUT',
        isFastFilling: remaining > 0 && remaining <= totalCapacity * 0.2, // Under 20% left
      };
    });

    return NextResponse.json({
      event: {
        ...event,
        tags: event.tags ? JSON.parse(event.tags) : [],
        galleryUrls: event.galleryUrls ? JSON.parse(event.galleryUrls) : [],
        ticketTypes: formattedTicketTypes,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
