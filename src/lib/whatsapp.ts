import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  wabaId: string;
  apiVersion: string;
  verifyToken: string;
  appSecret: string;
  authTemplateName: string;
  isConfigured: boolean;
}

/**
 * Returns current server-side WhatsApp Cloud API configuration.
 * Never exposed directly to the client.
 */
export function getWhatsAppConfig(): WhatsAppConfig {
  const accessToken = process.env.META_WHATSAPP_ACCESS_TOKEN || '';
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || '7794189252778687';
  const wabaId = process.env.META_WHATSAPP_BUSINESS_ACCOUNT_ID || '';
  const apiVersion = process.env.META_WHATSAPP_API_VERSION || 'v21.0';
  const verifyToken = process.env.META_WHATSAPP_VERIFY_TOKEN || 'ticketadda_whatsapp_webhook_verify_2026';
  const appSecret = process.env.META_WHATSAPP_APP_SECRET || '';
  const authTemplateName = process.env.META_WHATSAPP_AUTH_TEMPLATE_NAME || 'ticketadda_auth_code';

  const isConfigured = Boolean(
    accessToken &&
    !accessToken.includes('placeholder') &&
    phoneNumberId &&
    phoneNumberId !== ''
  );

  return {
    accessToken,
    phoneNumberId,
    wabaId,
    apiVersion,
    verifyToken,
    appSecret,
    authTemplateName,
    isConfigured,
  };
}

/**
 * Normalizes phone numbers to standard E.164 digits without leading '+' or spaces
 * As required by Meta WhatsApp Cloud API (e.g. 919876543210)
 */
export function normalizeWhatsAppPhone(rawPhone: string): string {
  let cleaned = rawPhone.replace(/[^\d]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  // Default to Indian country code (91) if 10 digits
  if (cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }
  return cleaned;
}

/**
 * Masks phone number for secure logging (e.g. +91 98*** **210)
 */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 8) return '***';
  const prefix = digits.substring(0, 4);
  const suffix = digits.substring(digits.length - 3);
  return `+${prefix}****${suffix}`;
}

/**
 * Verifies incoming Meta Webhook signature using HMAC-SHA256 with META_WHATSAPP_APP_SECRET.
 * Meta header format: 'sha256=<hex_digest>'
 */
export function verifyMetaWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const { appSecret } = getWhatsAppConfig();

  // If secret is not set, reject to enforce security
  if (!appSecret || appSecret.includes('placeholder')) {
    console.warn('[WhatsApp Webhook] ⚠️ META_WHATSAPP_APP_SECRET is not configured. Webhook signature verification rejected.');
    return false;
  }

  if (!signatureHeader) {
    console.warn('[WhatsApp Webhook] ⚠️ Missing X-Hub-Signature-256 header.');
    return false;
  }

  const parts = signatureHeader.split('=');
  if (parts.length !== 2 || parts[0] !== 'sha256') {
    console.warn('[WhatsApp Webhook] ⚠️ Malformed X-Hub-Signature-256 header format.');
    return false;
  }

  const receivedHash = parts[1];
  const expectedHash = crypto
    .createHmac('sha256', appSecret)
    .update(rawBody, 'utf8')
    .digest('hex');

  try {
    const receivedBuffer = Buffer.from(receivedHash, 'hex');
    const expectedBuffer = Buffer.from(expectedHash, 'hex');

    if (receivedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
  } catch (err) {
    console.error('[WhatsApp Webhook] Error during timingSafeEqual comparison:', err);
    return false;
  }
}

/**
 * Dispatches an approved WhatsApp Authentication OTP template message via Meta Graph API.
 * Never logs OTP in plaintext. Records outbound tracking in WhatsAppMessageLog.
 */
export async function sendWhatsAppAuthOtp(
  recipientPhone: string,
  otpCode: string
): Promise<{ success: boolean; wamid?: string; error?: string; errorCode?: string; isSimulated?: boolean }> {
  const config = getWhatsAppConfig();
  const normalizedPhone = normalizeWhatsAppPhone(recipientPhone);

  if (normalizedPhone.length < 10) {
    return { success: false, error: 'Invalid recipient phone number length' };
  }

  // Check if live credentials exist
  if (!config.isConfigured) {
    console.warn(
      `[WhatsApp OTP] ⚠️ Live credentials not set in environment. Simulated dispatch to ${maskPhone(normalizedPhone)}.`
    );
    return {
      success: false,
      error: 'WhatsApp Cloud API credentials not configured in server environment (META_WHATSAPP_ACCESS_TOKEN)',
      isSimulated: true,
    };
  }

  const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;

  // Payload for Meta AUTHENTICATION template
  // Includes body variable {{1}} for OTP and COPY_CODE button if configured
  const templatePayloadWithButton = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: normalizedPhone,
    type: 'template',
    template: {
      name: config.authTemplateName,
      language: {
        code: 'en_US',
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: otpCode,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [
            {
              type: 'text',
              text: otpCode,
            },
          ],
        },
      ],
    },
  };

  const templatePayloadBodyOnly = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: normalizedPhone,
    type: 'template',
    template: {
      name: config.authTemplateName,
      language: {
        code: 'en_US',
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: otpCode,
            },
          ],
        },
      ],
    },
  };

  try {
    console.log(`[WhatsApp OTP] Initiating Meta Cloud API request to ${maskPhone(normalizedPhone)} using template "${config.authTemplateName}"`);

    // First attempt with button template
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(templatePayloadWithButton),
    });

    let resJson = await res.json();

    // If template does not have button components, Meta returns error 132000 (parameter mismatch)
    // In that case, retry automatically with body-only component
    if (!res.ok && (resJson.error?.code === 132000 || resJson.error?.error_data?.details?.includes('button'))) {
      console.log('[WhatsApp OTP] Template does not expect button component. Retrying with body-only parameter...');
      res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(templatePayloadBodyOnly),
      });
      resJson = await res.json();
    }

    if (!res.ok) {
      const errorMsg = resJson.error?.message || 'Meta WhatsApp API request failed';
      const errorCode = String(resJson.error?.code || 'UNKNOWN_ERROR');
      console.error(`[WhatsApp OTP] ❌ Meta API error [${errorCode}]: ${errorMsg}`);

      // Log failure in database
      await prisma.whatsAppMessageLog.create({
        data: {
          recipientPhone: normalizedPhone,
          messageType: 'OTP',
          templateName: config.authTemplateName,
          status: 'FAILED',
          errorCode,
          errorMessage: errorMsg,
          metadata: JSON.stringify(resJson),
          failedAt: new Date(),
        },
      });

      return {
        success: false,
        error: errorMsg,
        errorCode,
      };
    }

    const wamid = resJson.messages?.[0]?.id;
    console.log(`[WhatsApp OTP] ✅ Meta accepted message for ${maskPhone(normalizedPhone)} | wamid: ${wamid}`);

    // Log outbound message in database with status 'SENT'
    await prisma.whatsAppMessageLog.create({
      data: {
        wamid,
        recipientPhone: normalizedPhone,
        messageType: 'OTP',
        templateName: config.authTemplateName,
        status: 'SENT',
        metadata: JSON.stringify(resJson),
        sentAt: new Date(),
      },
    });

    return {
      success: true,
      wamid,
    };
  } catch (error: any) {
    console.error('[WhatsApp OTP] Exception contacting Meta Graph API:', error);

    await prisma.whatsAppMessageLog.create({
      data: {
        recipientPhone: normalizedPhone,
        messageType: 'OTP',
        templateName: config.authTemplateName,
        status: 'FAILED',
        errorCode: 'NETWORK_ERROR',
        errorMessage: error.message || 'Network communication failure with Meta API',
        failedAt: new Date(),
      },
    });

    return {
      success: false,
      error: error.message || 'Could not connect to WhatsApp Cloud API',
      errorCode: 'NETWORK_ERROR',
    };
  }
}

/**
 * Dispatches a test WhatsApp message (for Admin diagnostic testing).
 */
export async function sendWhatsAppTestMessage(
  recipientPhone: string,
  customText?: string
): Promise<{ success: boolean; wamid?: string; error?: string; errorCode?: string; details?: any }> {
  const config = getWhatsAppConfig();
  const normalizedPhone = normalizeWhatsAppPhone(recipientPhone);

  if (!config.isConfigured) {
    return {
      success: false,
      error: 'WhatsApp Cloud API is not configured (missing META_WHATSAPP_ACCESS_TOKEN)',
    };
  }

  const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;

  // Use custom text message (within 24h conversation window) or test template
  const payload = customText
    ? {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'text',
        text: { preview_url: false, body: customText },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'template',
        template: {
          name: config.authTemplateName,
          language: { code: 'en_US' },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: '123456' }],
            },
          ],
        },
      };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const resJson = await res.json();

    if (!res.ok) {
      const errorMsg = resJson.error?.message || 'Failed to send WhatsApp test message';
      const errorCode = String(resJson.error?.code || 'ERROR');

      await prisma.whatsAppMessageLog.create({
        data: {
          recipientPhone: normalizedPhone,
          messageType: 'TEST',
          status: 'FAILED',
          errorCode,
          errorMessage: errorMsg,
          metadata: JSON.stringify(resJson),
          failedAt: new Date(),
        },
      });

      return {
        success: false,
        error: errorMsg,
        errorCode,
        details: resJson.error,
      };
    }

    const wamid = resJson.messages?.[0]?.id;

    await prisma.whatsAppMessageLog.create({
      data: {
        wamid,
        recipientPhone: normalizedPhone,
        messageType: 'TEST',
        status: 'SENT',
        metadata: JSON.stringify(resJson),
        sentAt: new Date(),
      },
    });

    return {
      success: true,
      wamid,
      details: resJson,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Error communicating with Meta Graph API',
      errorCode: 'FETCH_ERROR',
    };
  }
}

/**
 * Ingests and updates WhatsApp delivery statuses idempotently.
 * Status values: 'sent' | 'delivered' | 'read' | 'failed'
 */
export async function updateWhatsAppDeliveryStatus(statusObj: any): Promise<{ updated: boolean; wamid: string }> {
  const wamid = statusObj.id;
  const statusStr = (statusObj.status || '').toUpperCase(); // SENT | DELIVERED | READ | FAILED
  const timestamp = statusObj.timestamp ? new Date(parseInt(statusObj.timestamp, 10) * 1000) : new Date();
  const recipientPhone = statusObj.recipient_id || '';

  if (!wamid) {
    return { updated: false, wamid: '' };
  }

  const existing = await prisma.whatsAppMessageLog.findUnique({
    where: { wamid },
  });

  const updateData: any = {
    updatedAt: new Date(),
  };

  if (statusStr === 'DELIVERED') {
    updateData.status = 'DELIVERED';
    updateData.deliveredAt = timestamp;
  } else if (statusStr === 'READ') {
    updateData.status = 'READ';
    updateData.readAt = timestamp;
  } else if (statusStr === 'FAILED') {
    updateData.status = 'FAILED';
    updateData.failedAt = timestamp;
    if (statusObj.errors && statusObj.errors.length > 0) {
      updateData.errorCode = String(statusObj.errors[0].code || '');
      updateData.errorMessage = statusObj.errors[0].title || statusObj.errors[0].message || 'Delivery failed';
    }
  } else if (statusStr === 'SENT' && (!existing || existing.status === 'PENDING')) {
    updateData.status = 'SENT';
    updateData.sentAt = timestamp;
  }

  // Preserve existing metadata and append new status payload
  if (existing) {
    let mergedMetadata: any = {};
    try {
      if (existing.metadata) mergedMetadata = JSON.parse(existing.metadata);
    } catch {
      // ignore
    }
    mergedMetadata[`status_${statusStr.toLowerCase()}`] = statusObj;
    updateData.metadata = JSON.stringify(mergedMetadata);

    await prisma.whatsAppMessageLog.update({
      where: { id: existing.id },
      data: updateData,
    });
  } else {
    // If wamid not previously logged, create record idempotently
    await prisma.whatsAppMessageLog.create({
      data: {
        wamid,
        recipientPhone,
        messageType: 'NOTIFICATION',
        status: statusStr,
        sentAt: statusStr === 'SENT' ? timestamp : undefined,
        deliveredAt: statusStr === 'DELIVERED' ? timestamp : undefined,
        readAt: statusStr === 'READ' ? timestamp : undefined,
        failedAt: statusStr === 'FAILED' ? timestamp : undefined,
        errorCode: statusObj.errors?.[0]?.code ? String(statusObj.errors[0].code) : undefined,
        errorMessage: statusObj.errors?.[0]?.title || undefined,
        metadata: JSON.stringify({ initial_status: statusObj }),
      },
    });
  }

  return { updated: true, wamid };
}

/**
 * Returns sanitized WhatsApp status telemetry for Admin dashboard.
 * NEVER returns secrets, tokens, or app secret.
 */
export async function getWhatsAppAdminTelemetry() {
  const config = getWhatsAppConfig();

  // Metrics
  const [totalMessages, sentCount, deliveredCount, readCount, failedCount] = await Promise.all([
    prisma.whatsAppMessageLog.count(),
    prisma.whatsAppMessageLog.count({ where: { status: 'SENT' } }),
    prisma.whatsAppMessageLog.count({ where: { status: 'DELIVERED' } }),
    prisma.whatsAppMessageLog.count({ where: { status: 'READ' } }),
    prisma.whatsAppMessageLog.count({ where: { status: 'FAILED' } }),
  ]);

  // Last successful message
  const lastSuccess = await prisma.whatsAppMessageLog.findFirst({
    where: { status: { in: ['SENT', 'DELIVERED', 'READ'] } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      wamid: true,
      recipientPhone: true,
      messageType: true,
      status: true,
      sentAt: true,
      deliveredAt: true,
      readAt: true,
      createdAt: true,
    },
  });

  // Last failure
  const lastFailure = await prisma.whatsAppMessageLog.findFirst({
    where: { status: 'FAILED' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      wamid: true,
      recipientPhone: true,
      errorCode: true,
      errorMessage: true,
      failedAt: true,
      createdAt: true,
    },
  });

  // Recent 15 logs
  const recentLogs = await prisma.whatsAppMessageLog.findMany({
    take: 15,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      wamid: true,
      recipientPhone: true,
      messageType: true,
      templateName: true,
      status: true,
      errorCode: true,
      errorMessage: true,
      sentAt: true,
      deliveredAt: true,
      readAt: true,
      failedAt: true,
      createdAt: true,
    },
  });

  return {
    connection: {
      isConfigured: config.isConfigured,
      phoneNumberId: config.phoneNumberId,
      apiVersion: config.apiVersion,
      authTemplateName: config.authTemplateName,
      hasAccessToken: Boolean(config.accessToken && !config.accessToken.includes('placeholder')),
      hasAppSecret: Boolean(config.appSecret && !config.appSecret.includes('placeholder')),
      hasVerifyToken: Boolean(config.verifyToken && !config.verifyToken.includes('placeholder')),
      wabaIdConfigured: Boolean(config.wabaId),
    },
    metrics: {
      totalMessages,
      sentCount,
      deliveredCount,
      readCount,
      failedCount,
      deliveryRate:
        totalMessages > 0
          ? Math.round(((deliveredCount + readCount) / totalMessages) * 100)
          : 0,
    },
    lastSuccess,
    lastFailure,
    recentLogs,
  };
}
