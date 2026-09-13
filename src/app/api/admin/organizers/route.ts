import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all organizers with stats
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.toLowerCase() || '';

    const where: any = {};
    if (query) {
      where.OR = [
        { companyName: { contains: query } },
        { slug: { contains: query } },
        { contactEmail: { contains: query } },
      ];
    }

    const organizers = await prisma.organizer.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, status: true } },
        events: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            startDate: true,
            _count: { select: { orders: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ organizers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create organizer
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { companyName, slug, description, contactEmail, contactPhone, logoUrl, bannerUrl, isVerified = true } = body;

    if (!companyName || !contactEmail) {
      return NextResponse.json({ error: 'Company name and contact email are required' }, { status: 400 });
    }

    const cleanSlug = (slug || companyName).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const existingSlug = await prisma.organizer.findUnique({ where: { slug: cleanSlug } });
    if (existingSlug) {
      return NextResponse.json({ error: `An organizer with slug "${cleanSlug}" already exists.` }, { status: 400 });
    }

    // Find or create User for organizer
    let user = await prisma.user.findUnique({ where: { email: contactEmail } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: contactEmail,
          name: companyName,
          phone: contactPhone || null,
          role: 'ORGANIZER',
          isEmailVerified: true,
        },
      });
    } else if (user.role === 'CUSTOMER') {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: 'ORGANIZER' },
      });
    }

    const organizer = await prisma.organizer.create({
      data: {
        userId: user.id,
        companyName,
        slug: cleanSlug,
        description: description || null,
        contactEmail,
        contactPhone: contactPhone || null,
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        isVerified: Boolean(isVerified),
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'ORGANIZER_CREATED',
      resourceType: 'ORGANIZER',
      resourceId: organizer.id,
      afterValue: { companyName, slug: cleanSlug, contactEmail },
    });

    return NextResponse.json({ success: true, organizer });
  } catch (error: any) {
    console.error('Error creating organizer:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update organizer
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, companyName, description, contactEmail, contactPhone, logoUrl, bannerUrl, isVerified } = body;

    if (!id) return NextResponse.json({ error: 'Organizer ID required' }, { status: 400 });

    const existing = await prisma.organizer.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Organizer not found' }, { status: 404 });

    const data: any = {};
    if (companyName !== undefined) data.companyName = companyName;
    if (description !== undefined) data.description = description;
    if (contactEmail !== undefined) data.contactEmail = contactEmail;
    if (contactPhone !== undefined) data.contactPhone = contactPhone;
    if (logoUrl !== undefined) data.logoUrl = logoUrl;
    if (bannerUrl !== undefined) data.bannerUrl = bannerUrl;
    if (isVerified !== undefined) data.isVerified = Boolean(isVerified);

    const updated = await prisma.organizer.update({
      where: { id },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'ORGANIZER_UPDATED',
      resourceType: 'ORGANIZER',
      resourceId: id,
      beforeValue: { companyName: existing.companyName, isVerified: existing.isVerified },
      afterValue: data,
    });

    return NextResponse.json({ success: true, organizer: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE organizer
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Organizer ID required' }, { status: 400 });

    const organizer = await prisma.organizer.findUnique({
      where: { id },
      include: {
        events: {
          include: {
            _count: { select: { orders: true } },
          },
        },
      },
    });

    if (!organizer) return NextResponse.json({ error: 'Organizer not found' }, { status: 404 });

    const hasPaidEvents = organizer.events.some((ev) => ev._count.orders > 0);
    if (hasPaidEvents) {
      // Safely unverify instead of deleting
      await prisma.organizer.update({
        where: { id },
        data: { isVerified: false },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'ORGANIZER_UNVERIFIED_IN_LIEU_OF_DELETE',
        resourceType: 'ORGANIZER',
        resourceId: id,
        beforeValue: { isVerified: organizer.isVerified },
        afterValue: { isVerified: false, reason: 'Organizer has active event orders' },
      });

      return NextResponse.json({
        success: true,
        action: 'SUSPENDED',
        message: 'Organizer has events with existing customer orders. To prevent data corruption, organizer verification was revoked instead of hard deletion.',
      });
    }

    await prisma.organizer.delete({ where: { id } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'ORGANIZER_HARD_DELETED',
      resourceType: 'ORGANIZER',
      resourceId: id,
      beforeValue: { companyName: organizer.companyName },
    });

    return NextResponse.json({ success: true, action: 'DELETED', message: 'Organizer permanently removed.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
