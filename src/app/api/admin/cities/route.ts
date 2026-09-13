import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all cities
export async function GET() {
  try {
    const cities = await prisma.city.findMany({
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
    });
    return NextResponse.json({ cities });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create city
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { name, slug, state, country = 'India', isPopular = false, isActive = true } = body;

    if (!name || !state) {
      return NextResponse.json({ error: 'City name and state are required' }, { status: 400 });
    }

    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const existing = await prisma.city.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ error: `City "${cleanSlug}" already exists.` }, { status: 400 });
    }

    const city = await prisma.city.create({
      data: {
        name,
        slug: cleanSlug,
        state,
        country,
        isPopular: Boolean(isPopular),
        isActive: Boolean(isActive),
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CITY_CREATED',
      resourceType: 'CITY',
      resourceId: city.id,
      afterValue: { name, state, slug: cleanSlug },
    });

    return NextResponse.json({ success: true, city });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update city
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) return NextResponse.json({ error: 'City ID required' }, { status: 400 });

    const data: any = {};
    if (updates.name !== undefined) data.name = updates.name;
    if (updates.state !== undefined) data.state = updates.state;
    if (updates.country !== undefined) data.country = updates.country;
    if (updates.isPopular !== undefined) data.isPopular = Boolean(updates.isPopular);
    if (updates.isActive !== undefined) data.isActive = Boolean(updates.isActive);

    const updated = await prisma.city.update({
      where: { id },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CITY_UPDATED',
      resourceType: 'CITY',
      resourceId: id,
      afterValue: data,
    });

    return NextResponse.json({ success: true, city: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE city
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'City ID required' }, { status: 400 });

    const city = await prisma.city.findUnique({ where: { id } });
    if (!city) return NextResponse.json({ error: 'City not found' }, { status: 404 });

    const eventCount = await prisma.event.count({ where: { city: city.name } });
    if (eventCount > 0) {
      const deactivated = await prisma.city.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        action: 'DEACTIVATED',
        message: `City has ${eventCount} active events. It was deactivated instead of deleted.`,
        city: deactivated,
      });
    }

    await prisma.city.delete({ where: { id } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'CITY_DELETED',
      resourceType: 'CITY',
      resourceId: id,
      beforeValue: { name: city.name },
    });

    return NextResponse.json({ success: true, action: 'DELETED', message: 'City permanently removed.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
