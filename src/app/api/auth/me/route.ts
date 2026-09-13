import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-server';
import { prisma } from '@/lib/prisma';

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
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            event: { select: { id: true, title: true, slug: true, bannerUrl: true, startDate: true, venue: { select: { name: true, city: true } } } },
            tickets: { select: { id: true, ticketCode: true, attendeeName: true, status: true, ticketType: { select: { name: true } } } },
          },
        },
      },
    });

    return NextResponse.json({ user });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
