import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET all ticket types across events
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('eventId');
    const status = searchParams.get('status');

    const where: any = {};
    if (eventId) where.eventId = eventId;
    if (status && status !== 'ALL') where.status = status;

    const ticketTypes = await prisma.ticketType.findMany({
      where,
      include: {
        event: { select: { id: true, title: true, slug: true, status: true } },
        inventory: true,
        _count: {
          select: { tickets: true, orderItems: true },
        },
      },
      orderBy: [{ eventId: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ ticketTypes });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create or duplicate ticket type
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZER'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin or Organizer access required' }, { status: 403 });
    }

    const body = await req.json();

    // Check for DUPLICATE action
    if (body.action === 'DUPLICATE') {
      const source = await prisma.ticketType.findUnique({
        where: { id: body.ticketTypeId },
        include: { inventory: true },
      });

      if (!source) {
        return NextResponse.json({ error: 'Source ticket tier not found' }, { status: 404 });
      }

      const duplicated = await prisma.ticketType.create({
        data: {
          eventId: source.eventId,
          name: `${source.name} (Copy)`,
          category: source.category,
          description: source.description,
          priceInPaise: source.priceInPaise,
          originalPriceInPaise: source.originalPriceInPaise,
          totalCapacity: source.totalCapacity,
          maxPerOrder: source.maxPerOrder,
          salesStartTime: source.salesStartTime,
          salesEndTime: source.salesEndTime,
          sortOrder: source.sortOrder + 1,
          status: 'ACTIVE',
          isHidden: source.isHidden,
          isComplimentary: source.isComplimentary,
        },
      });

      await prisma.ticketInventory.create({
        data: {
          ticketTypeId: duplicated.id,
          totalCapacity: source.totalCapacity,
          soldCount: 0,
          reservedCount: 0,
          version: 0,
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'TICKET_TIER_DUPLICATED',
        resourceType: 'TICKET_TYPE',
        resourceId: duplicated.id,
        beforeValue: { sourceId: source.id },
        afterValue: { newId: duplicated.id, name: duplicated.name },
      });

      return NextResponse.json({ success: true, ticketType: duplicated });
    }

    const {
      eventId,
      name,
      category = 'GENERAL',
      description,
      priceInPaise,
      originalPriceInPaise,
      totalCapacity,
      maxPerOrder = 6,
      salesStartTime,
      salesEndTime,
      sortOrder = 0,
      status = 'ACTIVE',
      isHidden = false,
      isComplimentary = false,
    } = body;

    if (!eventId || !name || priceInPaise === undefined || !totalCapacity) {
      return NextResponse.json(
        { error: 'Event, tier name, price, and total capacity are required.' },
        { status: 400 }
      );
    }

    const parsedCapacity = parseInt(String(totalCapacity), 10);
    const parsedPrice = parseInt(String(priceInPaise), 10);

    if (parsedCapacity <= 0) {
      return NextResponse.json({ error: 'Total capacity must be greater than 0' }, { status: 400 });
    }
    if (parsedPrice < 0) {
      return NextResponse.json({ error: 'Price cannot be negative' }, { status: 400 });
    }

    // Atomic transaction to create ticket type and its inventory record
    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.ticketType.create({
        data: {
          eventId,
          name,
          category,
          description: description || null,
          priceInPaise: parsedPrice,
          originalPriceInPaise: originalPriceInPaise ? parseInt(String(originalPriceInPaise), 10) : null,
          totalCapacity: parsedCapacity,
          maxPerOrder: parseInt(String(maxPerOrder), 10) || 6,
          salesStartTime: salesStartTime ? new Date(salesStartTime) : null,
          salesEndTime: salesEndTime ? new Date(salesEndTime) : null,
          sortOrder: parseInt(String(sortOrder), 10) || 0,
          status,
          isHidden: Boolean(isHidden),
          isComplimentary: Boolean(isComplimentary),
        },
      });

      const inv = await tx.ticketInventory.create({
        data: {
          ticketTypeId: created.id,
          totalCapacity: parsedCapacity,
          soldCount: 0,
          reservedCount: 0,
          version: 0,
        },
      });

      return { ...created, inventory: inv };
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'TICKET_TIER_CREATED',
      resourceType: 'TICKET_TYPE',
      resourceId: result.id,
      afterValue: { name: result.name, priceInPaise: result.priceInPaise, capacity: parsedCapacity },
    });

    return NextResponse.json({ success: true, ticketType: result });
  } catch (error: any) {
    console.error('Error in tickets POST:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update ticket type and atomic capacity
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZER'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Ticket tier ID is required' }, { status: 400 });
    }

    const existing = await prisma.ticketType.findUnique({
      where: { id },
      include: { inventory: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Ticket tier not found' }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const data: any = {};
      if (updates.name !== undefined) data.name = updates.name;
      if (updates.category !== undefined) data.category = updates.category;
      if (updates.description !== undefined) data.description = updates.description;
      if (updates.priceInPaise !== undefined) data.priceInPaise = parseInt(String(updates.priceInPaise), 10);
      if (updates.originalPriceInPaise !== undefined) {
        data.originalPriceInPaise = updates.originalPriceInPaise ? parseInt(String(updates.originalPriceInPaise), 10) : null;
      }
      if (updates.maxPerOrder !== undefined) data.maxPerOrder = parseInt(String(updates.maxPerOrder), 10);
      if (updates.salesStartTime !== undefined) data.salesStartTime = updates.salesStartTime ? new Date(updates.salesStartTime) : null;
      if (updates.salesEndTime !== undefined) data.salesEndTime = updates.salesEndTime ? new Date(updates.salesEndTime) : null;
      if (updates.sortOrder !== undefined) data.sortOrder = parseInt(String(updates.sortOrder), 10);
      if (updates.status !== undefined) data.status = updates.status;
      if (updates.isHidden !== undefined) data.isHidden = Boolean(updates.isHidden);
      if (updates.isComplimentary !== undefined) data.isComplimentary = Boolean(updates.isComplimentary);

      if (updates.totalCapacity !== undefined) {
        const newCap = parseInt(String(updates.totalCapacity), 10);
        const sold = existing.inventory?.soldCount || 0;
        if (newCap < sold) {
          throw new Error(`Cannot reduce capacity to ${newCap} because ${sold} tickets have already been sold.`);
        }
        data.totalCapacity = newCap;

        await tx.ticketInventory.update({
          where: { ticketTypeId: id },
          data: { totalCapacity: newCap },
        });
      }

      return await tx.ticketType.update({
        where: { id },
        data,
        include: { inventory: true },
      });
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'TICKET_TIER_UPDATED',
      resourceType: 'TICKET_TYPE',
      resourceId: id,
      beforeValue: { name: existing.name, price: existing.priceInPaise, status: existing.status },
      afterValue: updates,
    });

    return NextResponse.json({ success: true, ticketType: updated });
  } catch (error: any) {
    console.error('Error updating ticket tier:', error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

// DELETE ticket tier (Safe deletion or safe archiving if sales exist)
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const forceArchive = searchParams.get('archive') === 'true';

    if (!id) return NextResponse.json({ error: 'Ticket tier ID required' }, { status: 400 });

    const ticketType = await prisma.ticketType.findUnique({
      where: { id },
      include: {
        inventory: true,
        _count: { select: { tickets: true, orderItems: true } },
      },
    });

    if (!ticketType) {
      return NextResponse.json({ error: 'Ticket tier not found' }, { status: 404 });
    }

    const soldCount = ticketType.inventory?.soldCount || 0;
    const ticketCount = ticketType._count.tickets || 0;
    const orderItemCount = ticketType._count.orderItems || 0;

    // If tickets have been sold or orders exist, DO NOT hard delete: archive it safely!
    if (soldCount > 0 || ticketCount > 0 || orderItemCount > 0 || forceArchive) {
      const archived = await prisma.ticketType.update({
        where: { id },
        data: {
          status: 'ARCHIVED',
          isHidden: true,
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'TICKET_TIER_ARCHIVED',
        resourceType: 'TICKET_TYPE',
        resourceId: id,
        beforeValue: { status: ticketType.status, soldCount },
        afterValue: { status: 'ARCHIVED', isHidden: true },
      });

      return NextResponse.json({
        success: true,
        action: 'ARCHIVED',
        message: `Ticket tier safely archived. Since ${soldCount} tickets were sold, records were preserved.`,
        ticketType: archived,
      });
    }

    // Safe Hard Delete: No sales or dependent records
    await prisma.$transaction([
      prisma.ticketReservation.deleteMany({ where: { ticketTypeId: id } }),
      prisma.ticketInventory.deleteMany({ where: { ticketTypeId: id } }),
      prisma.ticketType.delete({ where: { id } }),
    ]);

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'TICKET_TIER_DELETED',
      resourceType: 'TICKET_TYPE',
      resourceId: id,
      beforeValue: { name: ticketType.name, eventId: ticketType.eventId },
    });

    return NextResponse.json({
      success: true,
      action: 'DELETED',
      message: 'Ticket tier and inventory record permanently deleted.',
    });
  } catch (error: any) {
    console.error('Error deleting ticket tier:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
