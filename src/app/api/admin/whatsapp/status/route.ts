import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-server';
import { getWhatsAppAdminTelemetry } from '@/lib/whatsapp';

/**
 * GET /api/admin/whatsapp/status
 * Returns sanitized WhatsApp Cloud API telemetry and status for Admin dashboard.
 * Requires ADMIN or SUPER_ADMIN role.
 * NEVER returns secrets, tokens, or app secrets.
 */
export async function GET() {
  try {
    await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const telemetry = await getWhatsAppAdminTelemetry();

    return NextResponse.json(telemetry);
  } catch (error: any) {
    console.error('[Admin WhatsApp Status] Error:', error);
    return NextResponse.json({ error: error.message || 'Unauthorized' }, { status: 403 });
  }
}
