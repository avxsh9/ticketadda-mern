import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET coupons
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.toUpperCase().trim() || '';

    const coupons = await prisma.coupon.findMany({
      where: query ? { code: { contains: query } } : undefined,
      include: {
        event: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { validFrom: 'desc' },
    });

    return NextResponse.json({ coupons });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create coupon
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const {
      code,
      discountType = 'PERCENTAGE',
      discountValue,
      minOrderInPaise = 0,
      maxDiscountInPaise,
      maxUses = 500,
      validFrom,
      validUntil,
      isActive = true,
      eventId,
    } = body;

    if (!code || discountValue === undefined) {
      return NextResponse.json({ error: 'Coupon code and discount value are required' }, { status: 400 });
    }

    const cleanCode = code.toUpperCase().trim();
    const existing = await prisma.coupon.findUnique({ where: { code: cleanCode } });
    if (existing) {
      return NextResponse.json({ error: `Coupon code "${cleanCode}" already exists.` }, { status: 400 });
    }

    const created = await prisma.coupon.create({
      data: {
        code: cleanCode,
        discountType,
        discountValue: parseInt(String(discountValue), 10),
        minOrderInPaise: parseInt(String(minOrderInPaise), 10) || 0,
        maxDiscountInPaise: maxDiscountInPaise ? parseInt(String(maxDiscountInPaise), 10) : null,
        maxUses: maxUses ? parseInt(String(maxUses), 10) : null,
        validFrom: validFrom ? new Date(validFrom) : new Date(),
        validUntil: validUntil ? new Date(validUntil) : null,
        isActive: Boolean(isActive),
        eventId: eventId || null,
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'COUPON_CREATED',
      resourceType: 'COUPON',
      resourceId: created.id,
      afterValue: { code: created.code, discountType, discountValue },
    });

    return NextResponse.json({ success: true, coupon: created });
  } catch (error: any) {
    console.error('Error creating coupon:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update coupon
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) return NextResponse.json({ error: 'Coupon ID required' }, { status: 400 });

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });

    const data: any = {};
    if (updates.code !== undefined) {
      const cleanCode = updates.code.toUpperCase().trim();
      if (cleanCode !== existing.code) {
        const codeExists = await prisma.coupon.findUnique({ where: { code: cleanCode } });
        if (codeExists) return NextResponse.json({ error: `Code "${cleanCode}" already in use` }, { status: 400 });
      }
      data.code = cleanCode;
    }
    if (updates.discountType !== undefined) data.discountType = updates.discountType;
    if (updates.discountValue !== undefined) data.discountValue = parseInt(String(updates.discountValue), 10);
    if (updates.minOrderInPaise !== undefined) data.minOrderInPaise = parseInt(String(updates.minOrderInPaise), 10);
    if (updates.maxDiscountInPaise !== undefined) {
      data.maxDiscountInPaise = updates.maxDiscountInPaise ? parseInt(String(updates.maxDiscountInPaise), 10) : null;
    }
    if (updates.maxUses !== undefined) {
      data.maxUses = updates.maxUses ? parseInt(String(updates.maxUses), 10) : null;
    }
    if (updates.validUntil !== undefined) {
      data.validUntil = updates.validUntil ? new Date(updates.validUntil) : null;
    }
    if (updates.isActive !== undefined) data.isActive = Boolean(updates.isActive);
    if (updates.eventId !== undefined) data.eventId = updates.eventId || null;

    const updated = await prisma.coupon.update({
      where: { id },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'COUPON_UPDATED',
      resourceType: 'COUPON',
      resourceId: id,
      beforeValue: { code: existing.code, isActive: existing.isActive },
      afterValue: data,
    });

    return NextResponse.json({ success: true, coupon: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE coupon (Safe: deactivate if used in previous orders)
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Coupon ID required' }, { status: 400 });

    const coupon = await prisma.coupon.findUnique({ where: { id } });
    if (!coupon) return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });

    if (coupon.usedCount > 0) {
      const deactivated = await prisma.coupon.update({
        where: { id },
        data: { isActive: false },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'COUPON_DEACTIVATED_IN_LIEU_OF_DELETE',
        resourceType: 'COUPON',
        resourceId: id,
        beforeValue: { code: coupon.code, usedCount: coupon.usedCount },
        afterValue: { isActive: false },
      });

      return NextResponse.json({
        success: true,
        action: 'DEACTIVATED',
        message: `Coupon "${coupon.code}" has been redeemed ${coupon.usedCount} times. It was deactivated rather than deleted to preserve billing history.`,
        coupon: deactivated,
      });
    }

    await prisma.coupon.delete({ where: { id } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'COUPON_HARD_DELETED',
      resourceType: 'COUPON',
      resourceId: id,
      beforeValue: { code: coupon.code },
    });

    return NextResponse.json({ success: true, action: 'DELETED', message: 'Coupon permanently deleted.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
