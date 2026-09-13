import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';

// GET customers with search, filter, and complete profile stats
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.toLowerCase() || '';
    const status = searchParams.get('status');
    const role = searchParams.get('role');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (role && role !== 'ALL') where.role = role;
    if (query) {
      where.OR = [
        { name: { contains: query } },
        { email: { contains: query } },
        { phone: { contains: query } },
      ];
    }

    const customers = await prisma.user.findMany({
      where,
      include: {
        _count: {
          select: {
            orders: true,
            checkInsPerformed: true,
          },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            event: { select: { title: true, slug: true } },
            tickets: { select: { id: true, ticketCode: true, status: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ customers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH update customer status (ACTIVE | SUSPENDED | DISABLED) or role
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, role, isEmailVerified, isPhoneVerified } = body;

    if (!id) return NextResponse.json({ error: 'User ID is required' }, { status: 400 });

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Super Admin protection
    if (existing.role === 'SUPER_ADMIN' && currentUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only Super Admins can modify Super Admin accounts' }, { status: 403 });
    }

    const data: any = {};
    if (status !== undefined) data.status = status;
    if (role !== undefined) data.role = role;
    if (isEmailVerified !== undefined) data.isEmailVerified = Boolean(isEmailVerified);
    if (isPhoneVerified !== undefined) data.isPhoneVerified = Boolean(isPhoneVerified);

    const updated = await prisma.user.update({
      where: { id },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'USER_ACCOUNT_UPDATED',
      resourceType: 'USER',
      resourceId: id,
      beforeValue: { status: existing.status, role: existing.role },
      afterValue: data,
    });

    return NextResponse.json({
      success: true,
      message: `User ${updated.email} updated to ${updated.status}.`,
      user: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE customer (Supports TRASH with 15-day retention & PERMANENT deletion)
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    // Auto-purge any trashed accounts older than 15 days
    const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    await prisma.user.deleteMany({
      where: {
        status: 'TRASHED',
        trashedAt: { lt: fifteenDaysAgo },
      },
    });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const action = searchParams.get('action') || 'TRASH'; // 'TRASH' | 'PERMANENT' | 'RESTORE'

    if (!id) return NextResponse.json({ error: 'User ID is required' }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { id },
      include: { _count: { select: { orders: true, organizers: true } } },
    });

    if (!user) return NextResponse.json({ error: 'User not found in database records' }, { status: 404 });

    // Protect Super Admin accounts from deletion
    if (user.role === 'SUPER_ADMIN' && currentUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Super Admin accounts cannot be deleted or trashed.' }, { status: 403 });
    }

    // ACTION 1: RESTORE FROM TRASH
    if (action === 'RESTORE') {
      await prisma.user.update({
        where: { id },
        data: { status: 'ACTIVE', trashedAt: null },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'USER_RESTORED_FROM_TRASH',
        resourceType: 'USER',
        resourceId: id,
        payload: { email: user.email },
      });

      return NextResponse.json({
        success: true,
        action: 'RESTORED',
        message: `Account for ${user.email} has been restored to Active.`,
      });
    }

    // ACTION 2: PERMANENT HARD DELETE
    if (action === 'PERMANENT') {
      // Hard delete user record (foreign keys with onDelete: SetNull will gracefully preserve audit/orders)
      await prisma.user.delete({ where: { id } });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'USER_PERMANENTLY_DELETED',
        resourceType: 'USER',
        resourceId: id,
        payload: { email: user.email, name: user.name },
      });

      return NextResponse.json({
        success: true,
        action: 'PERMANENT_DELETED',
        message: `User ${user.email} has been permanently deleted from the database.`,
      });
    }

    // ACTION 3: MOVE TO TRASH (15-Day Retention Policy)
    // Frees unique phone constraint so user can re-register or use their phone if needed
    const oldPhone = user.phone;
    await prisma.user.update({
      where: { id },
      data: {
        status: 'TRASHED',
        trashedAt: new Date(),
        phone: null, // Released so it never causes unique constraint collision
      },
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'USER_MOVED_TO_TRASH',
      resourceType: 'USER',
      resourceId: id,
      payload: {
        email: user.email,
        name: user.name,
        releasedPhone: oldPhone,
        trashedAt: new Date(),
        retentionDays: 15,
      },
    });

    return NextResponse.json({
      success: true,
      action: 'TRASHED',
      message: `User ${user.email} moved to Trash Bin. It will be automatically deleted after 15 days. Mobile number has been released.`,
    });
  } catch (error: any) {
    console.error('Delete/Trash customer error:', error);
    return NextResponse.json({ error: 'Unable to process customer deletion. Please try again.' }, { status: 500 });
  }
}
