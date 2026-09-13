import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all events for admin management
export async function GET(req: Request) {
  try {
    const user = await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (category && category !== 'ALL') {
      where.category = category;
    }
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { slug: { contains: search } },
        { city: { contains: search } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        organizer: true,
        venue: true,
        ticketTypes: {
          include: { inventory: true },
        },
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ events });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create or duplicate event
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZER'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin or Organizer access required' }, { status: 403 });
    }

    const body = await req.json();

    // Check if DUPLICATE action
    if (body.action === 'DUPLICATE') {
      const sourceEvent = await prisma.event.findUnique({
        where: { id: body.eventId },
        include: { ticketTypes: true },
      });

      if (!sourceEvent) {
        return NextResponse.json({ error: 'Source event not found to duplicate' }, { status: 404 });
      }

      const newSlug = `${sourceEvent.slug}-copy-${Date.now().toString().slice(-4)}`;
      const duplicatedEvent = await prisma.event.create({
        data: {
          organizerId: sourceEvent.organizerId,
          venueId: sourceEvent.venueId,
          title: `${sourceEvent.title} (Copy)`,
          slug: newSlug,
          tagline: sourceEvent.tagline,
          description: sourceEvent.description,
          category: sourceEvent.category,
          tags: sourceEvent.tags,
          bannerUrl: sourceEvent.bannerUrl,
          posterUrl: sourceEvent.posterUrl,
          galleryUrls: sourceEvent.galleryUrls,
          startDate: sourceEvent.startDate,
          endDate: sourceEvent.endDate,
          gatesOpenTime: sourceEvent.gatesOpenTime,
          ageRestriction: sourceEvent.ageRestriction,
          dressCode: sourceEvent.dressCode,
          status: 'DRAFT',
          isFeatured: false,
          city: sourceEvent.city,
          seoTitle: sourceEvent.seoTitle,
          seoDescription: sourceEvent.seoDescription,
          termsConditions: sourceEvent.termsConditions,
        },
      });

      // Duplicate ticket tiers
      for (const tier of sourceEvent.ticketTypes) {
        const newTier = await prisma.ticketType.create({
          data: {
            eventId: duplicatedEvent.id,
            name: tier.name,
            category: tier.category,
            description: tier.description,
            priceInPaise: tier.priceInPaise,
            originalPriceInPaise: tier.originalPriceInPaise,
            totalCapacity: tier.totalCapacity,
            maxPerOrder: tier.maxPerOrder,
            salesStartTime: tier.salesStartTime,
            salesEndTime: tier.salesEndTime,
            sortOrder: tier.sortOrder,
            status: 'ACTIVE',
            isHidden: tier.isHidden,
            isComplimentary: tier.isComplimentary,
          },
        });

        await prisma.ticketInventory.create({
          data: {
            ticketTypeId: newTier.id,
            totalCapacity: tier.totalCapacity,
            soldCount: 0,
            reservedCount: 0,
            version: 0,
          },
        });
      }

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'EVENT_DUPLICATED',
        resourceType: 'EVENT',
        resourceId: duplicatedEvent.id,
        beforeValue: { sourceId: sourceEvent.id, title: sourceEvent.title },
        afterValue: { newId: duplicatedEvent.id, slug: newSlug },
      });

      return NextResponse.json({ success: true, event: duplicatedEvent });
    }

    const {
      title,
      slug,
      tagline,
      description,
      category = 'FESTIVAL',
      city = 'Bengaluru',
      bannerUrl,
      posterUrl,
      galleryUrls,
      tags,
      startDate,
      endDate,
      gatesOpenTime = '06:00 PM',
      ageRestriction = 'Open to All',
      dressCode = 'Festive Attire',
      status = 'DRAFT',
      isFeatured = false,
      seoTitle,
      seoDescription,
      termsConditions,
      venueId,
      customVenue,
      organizerId,
    } = body;

    if (!title || !slug || !description) {
      return NextResponse.json({ error: 'Title, slug, and description are required' }, { status: 400 });
    }

    // Slug validation and uniqueness
    const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const existing = await prisma.event.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ error: `An event with slug "${cleanSlug}" already exists.` }, { status: 400 });
    }

    // Ensure fallback organizer and venue exist if not supplied
    let resolvedOrganizerId = organizerId;
    if (!resolvedOrganizerId) {
      const defaultOrganizer = await prisma.organizer.findFirst();
      resolvedOrganizerId = defaultOrganizer?.id;
    }

    let resolvedVenueId = venueId;
    let createdCustomVenue = null;

    // Direct custom venue creation if provided by user
    if (customVenue && customVenue.name && customVenue.name.trim()) {
      const vName = customVenue.name.trim();
      const baseSlug = vName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      let vSlug = baseSlug;
      const existingVenue = await prisma.venue.findUnique({ where: { slug: vSlug } });
      if (existingVenue) {
        vSlug = `${baseSlug}-${Date.now().toString(36)}`;
      }
      createdCustomVenue = await prisma.venue.create({
        data: {
          name: vName,
          slug: vSlug,
          address: customVenue.address?.trim() || `${vName}, ${city}`,
          city: customVenue.city?.trim() || city,
          state: customVenue.state?.trim() || 'Karnataka',
          postalCode: customVenue.postalCode?.trim() || '560001',
          capacity: parseInt(String(customVenue.capacity), 10) || 1500,
          googleMapsUrl: customVenue.googleMapsUrl?.trim() || null,
          isActive: true,
        },
      });
      resolvedVenueId = createdCustomVenue.id;
    }

    if (!resolvedVenueId || resolvedVenueId === 'CREATE_NEW') {
      const defaultVenue = await prisma.venue.findFirst();
      resolvedVenueId = defaultVenue?.id;
    }

    if (!resolvedOrganizerId || !resolvedVenueId) {
      return NextResponse.json({ error: 'An active Organizer and Venue must exist to create an event.' }, { status: 400 });
    }

    const newEvent = await prisma.event.create({
      data: {
        title,
        slug: cleanSlug,
        tagline: tagline || null,
        description,
        category,
        city,
        bannerUrl: bannerUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
        posterUrl: posterUrl || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=85',
        galleryUrls: Array.isArray(galleryUrls) ? JSON.stringify(galleryUrls) : (typeof galleryUrls === 'string' ? galleryUrls : null),
        tags: Array.isArray(tags) ? JSON.stringify(tags) : (typeof tags === 'string' ? tags : null),
        startDate: startDate ? new Date(startDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        endDate: endDate ? new Date(endDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 + 5 * 3600 * 1000),
        gatesOpenTime,
        ageRestriction,
        dressCode,
        status,
        isFeatured: Boolean(isFeatured),
        seoTitle: seoTitle || title,
        seoDescription: seoDescription || tagline || description.slice(0, 160),
        termsConditions: termsConditions || null,
        venueId: resolvedVenueId,
        organizerId: resolvedOrganizerId,
      },
      include: {
        venue: true,
        organizer: true,
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'EVENT_CREATED',
      resourceType: 'EVENT',
      resourceId: newEvent.id,
      afterValue: { title: newEvent.title, slug: newEvent.slug, status: newEvent.status, venue: newEvent.venue?.name },
    });

    return NextResponse.json({ success: true, event: newEvent, createdVenue: createdCustomVenue });
  } catch (error: any) {
    console.error('Error creating event:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update event with all fields
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZER'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Event ID required for update' }, { status: 400 });
    }

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const data: any = {};
    if (updates.title !== undefined) data.title = updates.title;
    if (updates.slug !== undefined) {
      const cleanSlug = updates.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      // If changed, check uniqueness
      if (cleanSlug !== existing.slug) {
        const slugExists = await prisma.event.findUnique({ where: { slug: cleanSlug } });
        if (slugExists) {
          return NextResponse.json({ error: `Slug "${cleanSlug}" is already taken.` }, { status: 400 });
        }
      }
      data.slug = cleanSlug;
    }
    if (updates.tagline !== undefined) data.tagline = updates.tagline;
    if (updates.description !== undefined) data.description = updates.description;
    if (updates.category !== undefined) data.category = updates.category;
    if (updates.city !== undefined) data.city = updates.city;
    if (updates.bannerUrl !== undefined) data.bannerUrl = updates.bannerUrl;
    if (updates.posterUrl !== undefined) data.posterUrl = updates.posterUrl;
    if (updates.galleryUrls !== undefined) {
      data.galleryUrls = Array.isArray(updates.galleryUrls) ? JSON.stringify(updates.galleryUrls) : updates.galleryUrls;
    }
    if (updates.tags !== undefined) {
      data.tags = Array.isArray(updates.tags) ? JSON.stringify(updates.tags) : updates.tags;
    }
    if (updates.startDate !== undefined) data.startDate = new Date(updates.startDate);
    if (updates.endDate !== undefined) data.endDate = new Date(updates.endDate);
    if (updates.gatesOpenTime !== undefined) data.gatesOpenTime = updates.gatesOpenTime;
    if (updates.ageRestriction !== undefined) data.ageRestriction = updates.ageRestriction;
    if (updates.dressCode !== undefined) data.dressCode = updates.dressCode;
    if (updates.status !== undefined) data.status = updates.status;
    if (updates.isFeatured !== undefined) data.isFeatured = Boolean(updates.isFeatured);
    if (updates.seoTitle !== undefined) data.seoTitle = updates.seoTitle;
    if (updates.seoDescription !== undefined) data.seoDescription = updates.seoDescription;
    if (updates.termsConditions !== undefined) data.termsConditions = updates.termsConditions;
    
    let createdCustomVenue = null;
    if (updates.customVenue && updates.customVenue.name && updates.customVenue.name.trim()) {
      const vName = updates.customVenue.name.trim();
      const baseSlug = vName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      let vSlug = baseSlug;
      const existingVenue = await prisma.venue.findUnique({ where: { slug: vSlug } });
      if (existingVenue) {
        vSlug = `${baseSlug}-${Date.now().toString(36)}`;
      }
      createdCustomVenue = await prisma.venue.create({
        data: {
          name: vName,
          slug: vSlug,
          address: updates.customVenue.address?.trim() || `${vName}, ${updates.customVenue.city || existing.city}`,
          city: updates.customVenue.city?.trim() || existing.city || 'Bengaluru',
          state: updates.customVenue.state?.trim() || 'Karnataka',
          postalCode: updates.customVenue.postalCode?.trim() || '560001',
          capacity: parseInt(String(updates.customVenue.capacity), 10) || 1500,
          googleMapsUrl: updates.customVenue.googleMapsUrl?.trim() || null,
          isActive: true,
        },
      });
      data.venueId = createdCustomVenue.id;
    } else if (updates.venueId !== undefined && updates.venueId !== 'CREATE_NEW') {
      data.venueId = updates.venueId;
    }

    if (updates.organizerId !== undefined) data.organizerId = updates.organizerId;

    const updated = await prisma.event.update({
      where: { id },
      data,
      include: {
        venue: true,
        organizer: true,
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'EVENT_UPDATED',
      resourceType: 'EVENT',
      resourceId: id,
      beforeValue: { status: existing.status, title: existing.title, isFeatured: existing.isFeatured },
      afterValue: data,
    });

    return NextResponse.json({ success: true, event: updated, createdVenue: createdCustomVenue });
  } catch (error: any) {
    console.error('Error updating event:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE an event (Safe deletion or safe archiving if orders exist)
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('id');
    const forceArchive = searchParams.get('archive') === 'true';

    if (!eventId) return NextResponse.json({ error: 'Event ID required' }, { status: 400 });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        _count: { select: { orders: true, ticketTypes: true } },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const paidOrders = await prisma.order.count({
      where: { eventId, status: 'PAID' },
    });

    // If there are paid orders or forceArchive requested, we MUST NOT hard delete
    if (paidOrders > 0 || forceArchive) {
      const archived = await prisma.event.update({
        where: { id: eventId },
        data: { status: 'ARCHIVED', isFeatured: false },
      });

      // Also deactivate all ticket types so no new sales happen
      await prisma.ticketType.updateMany({
        where: { eventId },
        data: { status: 'PAUSED', isHidden: true },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'EVENT_ARCHIVED',
        resourceType: 'EVENT',
        resourceId: eventId,
        beforeValue: { status: event.status },
        afterValue: { status: 'ARCHIVED', paidOrdersCount: paidOrders },
      });

      return NextResponse.json({
        success: true,
        action: 'ARCHIVED',
        message: `Event safely archived. It has ${paidOrders} paid orders so financial records were preserved.`,
        event: archived,
      });
    }

    // Safe Hard Delete: Only when 0 paid orders exist
    // Remove coupons associated with this event
    await prisma.coupon.deleteMany({ where: { eventId } });
    // Remove staff assignments
    await prisma.staffAssignment.deleteMany({ where: { eventId } });
    // Clean up unpaid orders/reservations
    await prisma.ticketReservation.deleteMany({
      where: { ticketType: { eventId } },
    });
    await prisma.ticket.deleteMany({
      where: { order: { eventId } },
    });
    await prisma.orderItem.deleteMany({
      where: { order: { eventId } },
    });
    await prisma.order.deleteMany({ where: { eventId } });
    await prisma.ticketInventory.deleteMany({
      where: { ticketType: { eventId } },
    });
    await prisma.ticketType.deleteMany({ where: { eventId } });

    await prisma.event.delete({ where: { id: eventId } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'EVENT_HARD_DELETED',
      resourceType: 'EVENT',
      resourceId: eventId,
      beforeValue: { title: event.title, slug: event.slug },
    });

    return NextResponse.json({
      success: true,
      action: 'DELETED',
      message: 'Event and associated unbooked tiers deleted permanently.',
    });
  } catch (error: any) {
    console.error('Error deleting event:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
