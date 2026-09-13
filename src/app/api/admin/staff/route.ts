import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-server';
import { logAudit } from '@/lib/audit';
import bcrypt from 'bcryptjs';

// GET all gate staff members and their event assignments
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('eventId');

    const staffUsers = await prisma.user.findMany({
      where: {
        role: 'GATE_STAFF',
      },
      include: {
        staffAssignments: {
          where: eventId ? { eventId } : undefined,
          include: {
            event: { select: { id: true, title: true, slug: true, status: true } },
          },
        },
        _count: {
          select: { checkInsPerformed: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ staff: staffUsers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create staff account or assign staff to an event & gate
export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { action } = body;

    // 1. CREATE NEW GATE STAFF USER
    if (action === 'CREATE_STAFF_USER') {
      const { name, email, phone, password, eventId, gateName = 'Main Gate' } = body;

      if (!name || !email) {
        return NextResponse.json({ error: 'Name and email are required for staff user' }, { status: 400 });
      }

      let user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        // Upgrade role to GATE_STAFF if not already
        if (user.role === 'CUSTOMER') {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { role: 'GATE_STAFF' },
          });
        }
      } else {
        const passwordHash = password ? await bcrypt.hash(password, 10) : null;
        user = await prisma.user.create({
          data: {
            name,
            email,
            phone: phone || null,
            passwordHash,
            role: 'GATE_STAFF',
            isEmailVerified: true,
          },
        });
      }

      // If eventId provided, assign immediately
      let assignment = null;
      if (eventId) {
        assignment = await prisma.staffAssignment.upsert({
          where: {
            userId_eventId: {
              userId: user.id,
              eventId,
            },
          },
          update: {
            gateName,
            isActive: true,
          },
          create: {
            userId: user.id,
            eventId,
            gateName,
            isActive: true,
          },
        });
      }

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'STAFF_USER_CREATED',
        resourceType: 'USER',
        resourceId: user.id,
        afterValue: { name: user.name, email: user.email, eventId, gateName },
      });

      return NextResponse.json({ success: true, user, assignment });
    }

    // 2. ASSIGN EXISTING STAFF TO EVENT
    if (action === 'ASSIGN_EVENT') {
      const { userId, eventId, gateName = 'Main Gate' } = body;
      if (!userId || !eventId) {
        return NextResponse.json({ error: 'User ID and Event ID are required' }, { status: 400 });
      }

      const assignment = await prisma.staffAssignment.upsert({
        where: {
          userId_eventId: { userId, eventId },
        },
        update: {
          gateName,
          isActive: true,
        },
        create: {
          userId,
          eventId,
          gateName,
          isActive: true,
        },
      });

      await logAudit({
        userId: currentUser.userId,
        actorRole: currentUser.role,
        action: 'STAFF_ASSIGNED_TO_EVENT',
        resourceType: 'STAFF_ASSIGNMENT',
        resourceId: assignment.id,
        afterValue: { userId, eventId, gateName },
      });

      return NextResponse.json({ success: true, assignment });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Staff management error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH toggle staff assignment access or update gate
export async function PATCH(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const body = await req.json();
    const { assignmentId, isActive, gateName } = body;

    if (!assignmentId) return NextResponse.json({ error: 'Assignment ID required' }, { status: 400 });

    const existing = await prisma.staffAssignment.findUnique({ where: { id: assignmentId } });
    if (!existing) return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });

    const data: any = {};
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (gateName !== undefined) data.gateName = gateName;

    const updated = await prisma.staffAssignment.update({
      where: { id: assignmentId },
      data,
    });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'STAFF_ASSIGNMENT_UPDATED',
      resourceType: 'STAFF_ASSIGNMENT',
      resourceId: assignmentId,
      beforeValue: { isActive: existing.isActive, gateName: existing.gateName },
      afterValue: data,
    });

    return NextResponse.json({ success: true, assignment: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE remove staff assignment access
export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('assignmentId');

    if (!assignmentId) return NextResponse.json({ error: 'Assignment ID required' }, { status: 400 });

    await prisma.staffAssignment.delete({ where: { id: assignmentId } });

    await logAudit({
      userId: currentUser.userId,
      actorRole: currentUser.role,
      action: 'STAFF_ASSIGNMENT_REMOVED',
      resourceType: 'STAFF_ASSIGNMENT',
      resourceId: assignmentId,
    });

    return NextResponse.json({ success: true, message: 'Gate staff access revoked for event.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
