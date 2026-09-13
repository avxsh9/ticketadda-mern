import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const events = await prisma.event.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        organizer: {
          select: { id: true, companyName: true, slug: true, logoUrl: true, isVerified: true },
        },
        venue: true,
        ticketTypes: {
          where: { status: 'ACTIVE' },
          select: { id: true, name: true, priceInPaise: true, originalPriceInPaise: true, status: true },
          orderBy: { priceInPaise: 'asc' },
        },
      },
      orderBy: { startDate: 'asc' },
    });

    return NextResponse.json({ events });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
