import { NextResponse } from 'next/server';
import {
  verifyMetaWebhookSignature,
  updateWhatsAppDeliveryStatus,
  maskPhone,
  getWhatsAppConfig,
} from '@/lib/whatsapp';

/**
 * GET /api/webhooks/whatsapp
 * Meta Webhook Challenge Verification Handshake
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    const config = getWhatsAppConfig();

    console.log(`[WhatsApp Webhook Handshake] hub.mode: ${mode} | token: ${token ? '***' : 'missing'}`);

    if (mode === 'subscribe' && token === config.verifyToken) {
      console.log('[WhatsApp Webhook Handshake] ✅ Challenge token matched successfully. Webhook verified.');
      // Meta requires returning the challenge as raw text with 200 status
      return new Response(challenge, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain',
        },
      });
    }

    console.warn('[WhatsApp Webhook Handshake] ❌ Verification token mismatch or invalid mode.');
    return NextResponse.json({ error: 'Verification token mismatch' }, { status: 403 });
  } catch (error: any) {
    console.error('[WhatsApp Webhook GET] Handshake error:', error);
    return NextResponse.json({ error: 'Webhook verification error' }, { status: 500 });
  }
}

/**
 * POST /api/webhooks/whatsapp
 * Ingests Meta WhatsApp Cloud API events (delivery statuses and incoming messages).
 * Verifies authenticity using X-Hub-Signature-256 HMAC-SHA256 signature.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signatureHeader = req.headers.get('x-hub-signature-256');

    // 1. Authenticity Verification
    // Check if secret is configured in server env
    const { appSecret } = getWhatsAppConfig();
    const isSecretConfigured = Boolean(appSecret && !appSecret.includes('placeholder'));

    if (isSecretConfigured) {
      const isValid = verifyMetaWebhookSignature(rawBody, signatureHeader);
      if (!isValid) {
        console.warn('⚠️ [WhatsApp Webhook] Invalid HMAC-SHA256 signature rejected.');
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
      }
    } else {
      console.warn('⚠️ [WhatsApp Webhook] META_WHATSAPP_APP_SECRET not configured. Accepting event for dev setup.');
    }

    // 2. Parse Payload
    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    if (payload.object !== 'whatsapp_business_account' || !Array.isArray(payload.entry)) {
      return NextResponse.json({ status: 'ignored', reason: 'unrecognized_object' }, { status: 200 });
    }

    // 3. Process Events
    for (const entry of payload.entry) {
      for (const change of entry.changes || []) {
        if (change.field === 'messages') {
          const value = change.value;

          // A) Status Updates (sent, delivered, read, failed)
          if (Array.isArray(value?.statuses)) {
            for (const statusObj of value.statuses) {
              const statusName = (statusObj.status || '').toUpperCase();
              console.log(
                `[WhatsApp Webhook] Status update: ${statusObj.id} → ${statusName} (${maskPhone(
                  statusObj.recipient_id || ''
                )})`
              );
              await updateWhatsAppDeliveryStatus(statusObj);
            }
          }

          // B) Incoming Customer Messages
          if (Array.isArray(value?.messages)) {
            for (const msg of value.messages) {
              const fromPhone = msg.from || '';
              console.log(
                `[WhatsApp Webhook] Inbound message received from ${maskPhone(fromPhone)} (id: ${msg.id}, type: ${
                  msg.type
                })`
              );
              // Safely acknowledge without taking destructive action
            }
          }
        }
      }
    }

    // Return 200 quickly so Meta marks the event as successfully delivered
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (error: any) {
    console.error('[WhatsApp Webhook POST] Processing error:', error);
    // Return 200 to prevent infinite Meta retry loops on uncaught processing errors
    return NextResponse.json({ status: 'error', message: error.message }, { status: 200 });
  }
}
