import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-server';

// GET all audit logs
export async function GET(req: Request) {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const { searchParams } = new URL(req.url);
    const resourceType = searchParams.get('resourceType');
    const action = searchParams.get('action');

    const where: any = {};
    if (resourceType && resourceType !== 'ALL') where.resourceType = resourceType;
    if (action && action !== 'ALL') where.action = { contains: action };

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json({ logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE all audit logs (Clean Audit Trail)
export async function DELETE(req: Request) {
  try {
    const user = await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const deleted = await prisma.auditLog.deleteMany({});

    return NextResponse.json({
      success: true,
      message: `Audit trail cleaned successfully (${deleted.count} entries removed).`,
      deletedCount: deleted.count,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to clean audit trail' }, { status: 500 });
  }
}
