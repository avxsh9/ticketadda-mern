import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all venues
export async function GET() {
  try {
    const venues = await prisma.venue.findMany({
      include: {
        _count: { select: { events: true } },
      },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ venues });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create venue
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      slug,
      address,
      city,
      state = 'Karnataka',
      postalCode = '560001',
      capacity = 1000,
      googleMapsUrl,
      latitude,
      longitude,
      isActive = true,
    } = body;

    if (!name || !address || !city) {
      return NextResponse.json({ error: 'Venue name, address, and city are required' }, { status: 400 });
    }

    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const existing = await prisma.venue.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ error: `Venue with slug "${cleanSlug}" already exists.` }, { status: 400 });
    }

    const venue = await prisma.venue.create({
      data: {
        name,
        slug: cleanSlug,
        address,
        city,
        state,
        postalCode,
        capacity: parseInt(String(capacity), 10) || 1000,
        googleMapsUrl: googleMapsUrl || null,
        latitude: latitude ? parseFloat(String(latitude)) : null,
        longitude: longitude ? parseFloat(String(longitude)) : null,
        isActive: Boolean(isActive),
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'VENUE_CREATED',
      resourceType: 'VENUE',
      resourceId: venue.id,
      afterValue: { name, city, slug: cleanSlug },
    });

    return NextResponse.json({ success: true, venue });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update venue
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) return NextResponse.json({ error: 'Venue ID required' }, { status: 400 });

    const data: any = {};
    if (updates.name !== undefined) data.name = updates.name;
    if (updates.address !== undefined) data.address = updates.address;
    if (updates.city !== undefined) data.city = updates.city;
    if (updates.state !== undefined) data.state = updates.state;
    if (updates.postalCode !== undefined) data.postalCode = updates.postalCode;
    if (updates.capacity !== undefined) data.capacity = parseInt(String(updates.capacity), 10);
    if (updates.googleMapsUrl !== undefined) data.googleMapsUrl = updates.googleMapsUrl;
    if (updates.latitude !== undefined) data.latitude = updates.latitude ? parseFloat(String(updates.latitude)) : null;
    if (updates.longitude !== undefined) data.longitude = updates.longitude ? parseFloat(String(updates.longitude)) : null;
    if (updates.isActive !== undefined) data.isActive = Boolean(updates.isActive);

    const updated = await prisma.venue.update({
      where: { id },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'VENUE_UPDATED',
      resourceType: 'VENUE',
      resourceId: id,
      afterValue: data,
    });

    return NextResponse.json({ success: true, venue: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE venue
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Venue ID required' }, { status: 400 });

    const venue = await prisma.venue.findUnique({
      where: { id },
      include: { _count: { select: { events: true } } },
    });

    if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

    if (venue._count.events > 0) {
      const deactivated = await prisma.venue.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        action: 'DEACTIVATED',
        message: `Venue is assigned to ${venue._count.events} events. It was deactivated rather than deleted.`,
        venue: deactivated,
      });
    }

    await prisma.venue.delete({ where: { id } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'VENUE_DELETED',
      resourceType: 'VENUE',
      resourceId: id,
      beforeValue: { name: venue.name },
    });

    return NextResponse.json({ success: true, action: 'DELETED', message: 'Venue removed permanently.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
