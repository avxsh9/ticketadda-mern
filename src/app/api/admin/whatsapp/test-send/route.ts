import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-server';
import { sendWhatsAppTestMessage, sendWhatsAppAuthOtp, normalizeWhatsAppPhone } from '@/lib/whatsapp';
import { logAudit } from '@/lib/audit';

/**
 * POST /api/admin/whatsapp/test-send
 * Admin diagnostic endpoint to test WhatsApp message sending end-to-end.
 * Requires ADMIN or SUPER_ADMIN role.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth(['ADMIN', 'SUPER_ADMIN']);
    const body = await req.json();
    const { phone, testType = 'OTP', customText } = body;

    if (!phone) {
      return NextResponse.json({ error: 'Recipient phone number is required' }, { status: 400 });
    }

    const normalizedPhone = normalizeWhatsAppPhone(phone);
    if (normalizedPhone.length < 10) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number' }, { status: 400 });
    }

    let result: any;

    if (testType === 'OTP') {
      // Dispatches a test 6-digit OTP using the configured authentication template
      const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
      result = await sendWhatsAppAuthOtp(normalizedPhone, testOtp);
    } else {
      // Dispatches custom text or template test
      result = await sendWhatsAppTestMessage(normalizedPhone, customText);
    }

    await logAudit({
      userId: user.userId,
      actorRole: user.role,
      action: 'ADMIN_WHATSAPP_TEST_DISPATCHED',
      resourceType: 'WHATSAPP_TEST',
      resourceId: normalizedPhone,
      payload: { testType, success: result.success, wamid: result.wamid, error: result.error },
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'WhatsApp message test failed',
          errorCode: result.errorCode,
          details: result.details,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Test WhatsApp message successfully submitted to Meta Graph API!`,
      wamid: result.wamid,
      recipient: normalizedPhone,
    });
  } catch (error: any) {
    console.error('[Admin WhatsApp Test Send] Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
