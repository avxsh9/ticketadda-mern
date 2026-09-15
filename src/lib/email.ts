import nodemailer, { type SendMailOptions } from 'nodemailer';
import { prisma } from './prisma';
import { generateTicketSignature, generateQrDataUrl, generateOrderSignature, generateQrPngBuffer } from './qr';
import {
  renderOtpEmail,
  renderOrderConfirmationEmail,
  renderRefundEmail,
  renderTestEmail,
  type TicketPassItem,
} from './email-templates';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  orderId?: string;
  userId?: string;
  template?: string;
  idempotencyKey?: string;
  forceResend?: boolean;
  attachments?: SendMailOptions['attachments'];
}

export interface SmtpHealthStatus {
  configured: boolean;
  connected: boolean;
  host: string;
  port: number;
  user: string;
  secure: boolean;
  from: string;
  error?: string;
}

/**
 * Returns SMTP configuration from environment variables.
 * Password is kept strictly server-side and never returned to clients.
 */
export function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.hostinger.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER || 'noreply@ticketadda.in';
  const pass = process.env.SMTP_PASSWORD || '';
  const fromName = process.env.MAIL_FROM_NAME || 'Ticket Adda';
  const fromEmail = process.env.MAIL_FROM_EMAIL || 'noreply@ticketadda.in';

  const isConfigured = Boolean(
    host &&
    user &&
    pass &&
    !pass.includes('placeholder') &&
    pass.trim() !== ''
  );

  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
    fromHeader: `"${fromName}" <${fromEmail}>`,
    isConfigured,
  };
}

/**
 * Creates and returns a Nodemailer transporter instance with Hostinger defaults.
 */
function createTransporter(customPort?: number, customSecure?: boolean) {
  const config = getSmtpConfig();
  const port = customPort ?? config.port;
  const secure = customSecure ?? (port === 465);

  return nodemailer.createTransport({
    host: config.host,
    port,
    secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    // Deliverability and timeout resilience
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
  });
}

/**
 * Verifies Hostinger SMTP connection and credentials.
 * NEVER returns or leaks the SMTP password.
 */
export async function verifySmtpConnection(): Promise<SmtpHealthStatus> {
  const config = getSmtpConfig();

  if (!config.isConfigured) {
    return {
      configured: false,
      connected: false,
      host: config.host,
      port: config.port,
      user: config.user,
      secure: config.secure,
      from: config.fromHeader,
      error: 'Transactional email is not configured (missing SMTP_PASSWORD in environment).',
    };
  }

  // 1. Try primary connection (Port 465 SSL/TLS)
  try {
    const primaryTransporter = createTransporter(config.port, config.secure);
    await primaryTransporter.verify();
    return {
      configured: true,
      connected: true,
      host: config.host,
      port: config.port,
      user: config.user,
      secure: config.secure,
      from: config.fromHeader,
    };
  } catch (primaryErr: any) {
    console.warn(`[SMTP Health] Primary port ${config.port} check failed: ${primaryErr.message}. Trying port 587 STARTTLS fallback...`);

    // 2. Fallback to Port 587 STARTTLS if port 465 fails
    try {
      const fallbackTransporter = createTransporter(587, false);
      await fallbackTransporter.verify();
      return {
        configured: true,
        connected: true,
        host: config.host,
        port: 587,
        user: config.user,
        secure: false,
        from: config.fromHeader,
      };
    } catch (fallbackErr: any) {
      console.error('[SMTP Health] Hostinger SMTP connection check failed:', fallbackErr.message);
      return {
        configured: true,
        connected: false,
        host: config.host,
        port: config.port,
        user: config.user,
        secure: config.secure,
        from: config.fromHeader,
        error: primaryErr.message || fallbackErr.message || 'SMTP handshake failed',
      };
    }
  }
}

/**
 * Centralized production-safe transactional email sender.
 * Never throws uncaught errors that would crash calling workflows.
 */
export async function sendEmail(
  options: SendEmailOptions
): Promise<{ success: boolean; messageId?: string; error?: string; skipped?: boolean }> {
  const { to, subject, html, text, replyTo, orderId, userId, template } = options;
  const config = getSmtpConfig();

  // 1. IDEMPOTENCY CHECK — If an identical confirmation email was already sent for this order, skip (unless forceResend is requested)
  if (!options.forceResend && orderId && template && template === 'ORDER_CONFIRMATION') {
    const alreadySent = await prisma.notification.findFirst({
      where: {
        orderId,
        template,
        status: 'SENT',
      },
    });

    if (alreadySent) {
      console.log(`[Email Idempotency] Order confirmation email already sent for order ${orderId}. Skipping duplicate send.`);
      return { success: true, skipped: true, messageId: alreadySent.providerMessageId || undefined };
    }
  }

  // 2. Check if SMTP is configured with live credentials
  if (!config.isConfigured) {
    const isDev = process.env.NODE_ENV !== 'production';
    console.warn(`[Email Service] ⚠️ SMTP credentials not configured. Email to ${to} (${subject}) recorded in dev/mock mode.`);

    // Record notification in DB for audit trail
    await prisma.notification.create({
      data: {
        userId: userId || null,
        type: 'EMAIL',
        recipient: to,
        subject,
        content: html,
        template: template || 'GENERAL',
        provider: 'HOSTINGER_SMTP (Dev Mode)',
        status: isDev ? 'SENT' : 'FAILED',
        errorMessage: isDev ? undefined : 'SMTP_PASSWORD not configured in server environment',
        orderId: orderId || null,
        sentAt: isDev ? new Date() : null,
      },
    });

    return {
      success: isDev,
      messageId: `dev-mock-${Date.now()}`,
      error: isDev ? undefined : 'Transactional email is not configured in server environment.',
    };
  }

  // 3. Dispatch via Hostinger SMTP
  try {
    let transporter = createTransporter();

    const mailOptions: SendMailOptions = {
      from: config.fromHeader,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>?/gm, ''), // fallback plain text
      replyTo: replyTo || 'contact@ticketadda.in',
      headers: {
        'X-Mailer': 'Ticket Adda Enterprise Mailer',
        'X-Entity-Ref-ID': orderId || `${Date.now()}`,
      },
      attachments: options.attachments,
    };

    let info: any;
    try {
      info = await transporter.sendMail(mailOptions);
    } catch (sendErr: any) {
      // If primary port 465 timed out or failed, try port 587 STARTTLS
      if (config.port === 465) {
        console.warn(`[Email Service] Port 465 attempt failed (${sendErr.message}). Retrying on Port 587 STARTTLS...`);
        const fallbackTransporter = createTransporter(587, false);
        info = await fallbackTransporter.sendMail(mailOptions);
      } else {
        throw sendErr;
      }
    }

    const providerMessageId = info?.messageId || `msg_${Date.now()}`;
    console.log(`[Email Service] ✅ Email delivered to ${to} | Subject: "${subject}" | MessageId: ${providerMessageId}`);

    // Record successful delivery
    await prisma.notification.create({
      data: {
        userId: userId || null,
        type: 'EMAIL',
        recipient: to,
        subject,
        content: html,
        template: template || 'GENERAL',
        provider: 'HOSTINGER_SMTP',
        providerMessageId,
        orderId: orderId || null,
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    return { success: true, messageId: providerMessageId };
  } catch (error: any) {
    const errorMsg = error.message || 'SMTP transmission error';
    console.error(`[Email Service] ❌ Failed to dispatch email to ${to}:`, errorMsg);

    // Record failure in DB without leaking password
    await prisma.notification.create({
      data: {
        userId: userId || null,
        type: 'EMAIL',
        recipient: to,
        subject,
        content: html,
        template: template || 'GENERAL',
        provider: 'HOSTINGER_SMTP',
        orderId: orderId || null,
        status: 'FAILED',
        errorMessage: errorMsg,
      },
    });

    return { success: false, error: errorMsg };
  }
}

/**
 * Dispatches a 6-digit OTP verification email.
 */
export async function sendOtpEmail(
  toEmail: string,
  otpCode: string,
  purpose = 'Sign In'
): Promise<{ success: boolean; error?: string }> {
  const { html, text } = renderOtpEmail({
    otpCode,
    purpose,
    expiryMinutes: 10,
    supportEmail: 'contact@ticketadda.in',
  });

  return await sendEmail({
    to: toEmail.toLowerCase().trim(),
    subject: `Your Ticket Adda Verification Code: ${otpCode}`,
    html,
    text,
    template: 'EMAIL_OTP',
  });
}

/**
 * Composes and sends ticket confirmation email with cryptographic QR passes.
 * Fully idempotent to avoid duplicate emails on payment retries.
 */
export async function sendOrderConfirmationEmail(
  orderId: string,
  options?: { forceResend?: boolean }
): Promise<boolean> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        event: { include: { venue: true } },
        orderItems: { include: { ticketType: true } },
        tickets: { include: { ticketType: true } },
      },
    });

    if (!order || !order.customerEmail) return false;

    const totalCount = order.tickets.length;

    // Generate Master Gate Pass QR Code (represents all tickets in this order)
    const orderSig = generateOrderSignature(order.orderNumber, order.eventId);
    const orderQrPayload = {
      type: 'ORDER_PASS',
      orderNumber: order.orderNumber,
      oId: order.id,
      eId: order.eventId,
      count: totalCount,
      holder: order.customerName,
      sig: orderSig,
    };

    const masterQrBuffer = await generateQrPngBuffer(orderQrPayload);
    const masterQrDataUrl = await generateQrDataUrl(orderQrPayload);
    const masterQrCid = 'master-gate-pass-qr';

    // Enrich ticket items list for attendees breakdown
    const ticketItems: TicketPassItem[] = await Promise.all(
      order.tickets.map(async (t: {
        id: string;
        ticketCode: string;
        attendeeName: string;
        qrData: string | null;
        qrSignature: string | null;
        ticketType?: { name: string } | null;
      }) => {
        let qrCodeDataUrl = t.qrData;
        if (!qrCodeDataUrl || !qrCodeDataUrl.startsWith('data:image/')) {
          const sig = t.qrSignature || generateTicketSignature(t.ticketCode, order.eventId);
          qrCodeDataUrl = await generateQrDataUrl({
            tId: t.id,
            code: t.ticketCode,
            eId: order.eventId,
            type: t.ticketType?.name || 'General Entry',
            holder: t.attendeeName,
            sig,
          });
        }
        return {
          ticketCode: t.ticketCode,
          attendeeName: t.attendeeName,
          tierName: t.ticketType?.name || 'Standard Pass',
          qrCodeDataUrl,
        };
      })
    );

    const eventDate = new Date(order.event.startDate).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const totalInRupees = (order.totalAmountInPaise / 100).toFixed(2);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ticketadda.in';

    const { html, text } = renderOrderConfirmationEmail({
      customerName: order.customerName,
      orderNumber: order.orderNumber,
      eventTitle: order.event.title,
      eventDate,
      eventTime: order.event.gatesOpenTime || 'Gates open: 06:00 PM',
      venueName: order.event.venue?.name || 'Event Venue',
      venueAddress: order.event.venue?.address || 'Venue Address',
      tickets: ticketItems,
      totalAmountRupees: totalInRupees,
      totalTicketsCount: totalCount,
      masterQrCid,
      masterQrDataUrl,
      viewOrderUrl: `${appUrl}/my-tickets`,
      appUrl,
      supportEmail: 'contact@ticketadda.in',
    });

    const result = await sendEmail({
      to: order.customerEmail,
      subject: `Your Official Gate Pass for ${order.event.title} [${totalCount} ${totalCount > 1 ? 'Passes' : 'Pass'}] — Order ${order.orderNumber}`,
      html,
      text,
      orderId: order.id,
      userId: order.userId || undefined,
      template: 'ORDER_CONFIRMATION',
      forceResend: options?.forceResend,
      attachments: [
        {
          filename: `ticketadda-gate-pass-${order.orderNumber}.png`,
          content: masterQrBuffer,
          cid: masterQrCid,
          contentType: 'image/png',
        },
      ],
    });

    return result.success;
  } catch (err: any) {
    console.error('[sendOrderConfirmationEmail] Error generating passes email:', err);
    return false;
  }
}

/**
 * Sends customer refund notification.
 */
export async function sendRefundEmail(
  refundId: string,
  status: 'INITIATED' | 'PROCESSED' | 'FAILED' = 'INITIATED'
): Promise<boolean> {
  try {
    const refund = await prisma.refund.findUnique({
      where: { id: refundId },
      include: {
        order: {
          include: { event: true },
        },
      },
    });

    if (!refund || !refund.order.customerEmail) return false;

    const refundRupees = (refund.amountInPaise / 100).toFixed(2);

    const { html, text } = renderRefundEmail({
      customerName: refund.order.customerName,
      orderNumber: refund.order.orderNumber,
      eventTitle: refund.order.event.title,
      refundAmountRupees: refundRupees,
      reason: refund.reason,
      status,
      gatewayRefundId: refund.gatewayRefundId || undefined,
      supportEmail: 'contact@ticketadda.in',
    });

    const result = await sendEmail({
      to: refund.order.customerEmail,
      subject: `Refund Notice for ${refund.order.event.title} [Order ${refund.order.orderNumber}]`,
      html,
      text,
      orderId: refund.order.id,
      userId: refund.order.userId || undefined,
      template: 'REFUND_NOTICE',
    });

    return result.success;
  } catch (err: any) {
    console.error('[sendRefundEmail] Error dispatching refund email:', err);
    return false;
  }
}

/**
 * Admin Diagnostic Test Email function.
 */
export async function sendTestEmail(
  toEmail: string
): Promise<{ success: boolean; messageId?: string; error?: string; host?: string; port?: number }> {
  const config = getSmtpConfig();

  const { html, text } = renderTestEmail({
    recipient: toEmail,
    timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
    smtpHost: config.host,
    smtpPort: config.port,
    supportEmail: 'contact@ticketadda.in',
  });

  const result = await sendEmail({
    to: toEmail,
    subject: `Ticket Adda &bull; Hostinger SMTP Diagnostic Test [${Date.now().toString().slice(-4)}]`,
    html,
    text,
    template: 'TEST_EMAIL',
  });

  return {
    ...result,
    host: config.host,
    port: config.port,
  };
}
