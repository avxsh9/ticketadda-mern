import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-server';
import { verifySmtpConnection } from '@/lib/email';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/admin/email/status
 * Returns sanitized Hostinger SMTP configuration, connection health check,
 * and recent email delivery telemetry for Admin dashboard.
 * Requires ADMIN or SUPER_ADMIN role.
 * NEVER returns passwords or secrets.
 */
export async function GET() {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);

    const connection = await verifySmtpConnection();

    // Fetch recent email notification logs (last 30)
    const recentNotifications = await prisma.notification.findMany({
      where: { type: 'EMAIL' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        type: true,
        template: true,
        provider: true,
        providerMessageId: true,
        status: true,
        errorMessage: true,
        orderId: true,
        createdAt: true,
        metadata: true,
      },
    });

    // Compute stats
    const totalSent = await prisma.notification.count({
      where: { type: 'EMAIL', status: 'SENT' },
    });
    const totalFailed = await prisma.notification.count({
      where: { type: 'EMAIL', status: 'FAILED' },
    });

    return NextResponse.json({
      connection,
      stats: {
        totalSent,
        totalFailed,
      },
      recentNotifications,
    });
  } catch (error: any) {
    console.error('[Admin Email Status] Error:', error);
    return NextResponse.json({ error: error.message || 'Unauthorized' }, { status: 403 });
  }
}
