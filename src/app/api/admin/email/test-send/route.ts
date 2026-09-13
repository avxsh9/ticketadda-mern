import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-server';
import { sendTestEmail, sendOtpEmail } from '@/lib/email';
import { logAudit } from '@/lib/audit';

/**
 * POST /api/admin/email/test-send
 * Admin diagnostic endpoint to test Hostinger SMTP email sending end-to-end.
 * Requires ADMIN or SUPER_ADMIN role.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const body = await req.json();
    const { to, testType = 'TEST_EMAIL' } = body;

    if (!to || typeof to !== 'string' || !to.includes('@')) {
      return NextResponse.json({ error: 'Valid recipient email address is required' }, { status: 400 });
    }

    const trimmedEmail = to.trim().toLowerCase();
    let result: any;

    if (testType === 'OTP') {
      const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
      result = await sendOtpEmail(trimmedEmail, testOtp);
    } else {
      result = await sendTestEmail(trimmedEmail);
    }

    await logAudit({
      userId: user.userId,
      actorRole: user.role,
      action: 'ADMIN_EMAIL_TEST_DISPATCHED',
      resourceType: 'EMAIL_TEST',
      resourceId: trimmedEmail,
      payload: {
        testType,
        success: result.success,
        messageId: result.messageId,
        error: result.error,
      },
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Email dispatch failed. Verify Hostinger SMTP credentials in .env',
          host: result.host,
          port: result.port,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Diagnostic test email dispatched successfully to ${trimmedEmail}!`,
      messageId: result.messageId,
      host: result.host,
      port: result.port,
      recipient: trimmedEmail,
    });
  } catch (error: any) {
    console.error('[Admin Email Test Send] Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
