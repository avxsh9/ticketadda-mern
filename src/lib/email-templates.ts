/**
 * Ticket Adda — Production Transactional Email Templates
 * Branded HTML with inline styles & plain-text fallbacks
 * Designed for maximum email client compatibility (Gmail, Outlook, Apple Mail)
 */

export interface BaseTemplateData {
  appUrl?: string;
  supportEmail?: string;
  supportPhone?: string;
}

export interface OtpEmailData extends BaseTemplateData {
  recipientName?: string;
  otpCode: string;
  purpose?: string;
  expiryMinutes?: number;
}

export interface TicketPassItem {
  ticketCode: string;
  attendeeName: string;
  tierName: string;
  qrCodeDataUrl?: string;
}

export interface OrderConfirmationEmailData extends BaseTemplateData {
  customerName: string;
  orderNumber: string;
  eventTitle: string;
  eventDate: string;
  eventTime?: string;
  venueName: string;
  venueAddress: string;
  tickets: TicketPassItem[];
  totalAmountRupees: string;
  viewOrderUrl?: string;
  totalTicketsCount?: number;
  masterQrCid?: string;
  masterQrDataUrl?: string;
}

export interface RefundEmailData extends BaseTemplateData {
  customerName: string;
  orderNumber: string;
  eventTitle: string;
  refundAmountRupees: string;
  reason?: string;
  status: 'INITIATED' | 'PROCESSED' | 'FAILED';
  gatewayRefundId?: string;
}

export interface PaymentFailedEmailData extends BaseTemplateData {
  customerName: string;
  orderNumber: string;
  eventTitle: string;
  failureReason?: string;
  retryUrl?: string;
}

export interface TestEmailData extends BaseTemplateData {
  recipient: string;
  timestamp: string;
  smtpHost: string;
  smtpPort: number;
}

const BRAND_ORANGE = '#FF5500';
const BRAND_DARK = '#07080C';
const BRAND_SURFACE = '#0E1017';
const BRAND_CARD = '#131620';
const TEXT_MUTED = '#A39E96';

function emailHeader(subTitle?: string) {
  return `
    <div style="padding: 28px 24px; text-align: center; background: linear-gradient(180deg, rgba(255, 85, 0, 0.18) 0%, #0E1017 100%); border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
      <table cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
        <tr>
          <td align="center">
            <div style="font-size: 26px; font-weight: 900; letter-spacing: 2px; color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              TICKET <span style="color: ${BRAND_ORANGE};">ADDA</span>
            </div>
            <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: ${BRAND_ORANGE}; font-weight: 700; margin-top: 4px;">
              Official Passes &bull; Live Experiences
            </div>
          </td>
        </tr>
      </table>
      ${
        subTitle
          ? `<div style="margin-top: 14px; display: inline-block; padding: 4px 12px; border-radius: 20px; background: rgba(37, 211, 102, 0.15); border: 1px solid rgba(37, 211, 102, 0.3); font-size: 12px; font-weight: 700; color: #25D366; letter-spacing: 0.5px;">${subTitle}</div>`
          : ''
      }
    </div>
  `;
}

function emailFooter(supportEmail = 'contact@ticketadda.in', supportPhone = '+91 99887 76655') {
  return `
    <div style="padding: 24px; background: #08090E; border-top: 1px solid rgba(255, 255, 255, 0.06); text-align: center; font-size: 12px; color: #68645E; line-height: 1.6;">
      <div style="margin-bottom: 8px;">
        Need assistance? Contact our concierge at <a href="mailto:${supportEmail}" style="color: ${BRAND_ORANGE}; text-decoration: none;">${supportEmail}</a> or call <strong>${supportPhone}</strong>
      </div>
      <div style="margin-bottom: 12px; font-size: 11px;">
        Official Indian Live Festivals &amp; Concerts Platform &bull; 256-Bit SSL Cryptographically Signed Passes
      </div>
      <div style="font-size: 10px; color: #4A4641;">
        &copy; ${new Date().getFullYear()} Ticket Adda Technologies. All rights reserved. Do not share your digital QR pass with anyone to prevent unauthorized gate rejection.
      </div>
    </div>
  `;
}

/**
 * 1. Email OTP Template (HTML + Plaintext)
 */
export function renderOtpEmail(data: OtpEmailData): { html: string; text: string } {
  const expiry = data.expiryMinutes || 10;
  const name = data.recipientName || 'Valued Attendee';
  const purpose = data.purpose || 'Sign In';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your Ticket Adda Verification Code</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${BRAND_DARK}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #FAF8F5;">
      <div style="max-width: 580px; margin: 30px auto; background-color: ${BRAND_SURFACE}; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 12px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.6);">
        ${emailHeader('SECURE PASSCODE')}
        
        <div style="padding: 32px 28px;">
          <div style="font-size: 16px; font-weight: 700; color: #FAF8F5; margin-bottom: 8px;">
            Hello ${name},
          </div>
          <div style="font-size: 14px; color: ${TEXT_MUTED}; line-height: 1.6; margin-bottom: 24px;">
            Use the official 6-digit one-time passcode below to complete your <strong>${purpose}</strong> on Ticket Adda.
          </div>

          <!-- OTP DISPLAY BOX -->
          <div style="background: ${BRAND_CARD}; border: 2px solid ${BRAND_ORANGE}; border-radius: 10px; padding: 22px; text-align: center; margin: 0 0 24px 0;">
            <div style="font-size: 11px; text-transform: uppercase; color: ${TEXT_MUTED}; letter-spacing: 1.5px; font-weight: 700; margin-bottom: 6px;">
              Your One-Time Passcode
            </div>
            <div style="font-family: 'SFMono-Regular', Consolas, Monaco, monospace; font-size: 34px; font-weight: 900; letter-spacing: 10px; color: #FFFFFF; text-shadow: 0 2px 10px rgba(255, 85, 0, 0.4);">
              ${data.otpCode}
            </div>
            <div style="font-size: 12px; color: #E5A83B; font-weight: 600; margin-top: 8px;">
              ⏱ Valid for ${expiry} minutes &bull; Single-use only
            </div>
          </div>

          <div style="background: rgba(255, 255, 255, 0.03); border-radius: 6px; padding: 14px; border: 1px solid rgba(255, 255, 255, 0.06); margin-bottom: 20px;">
            <div style="font-size: 12px; color: #FAF8F5; font-weight: 600; margin-bottom: 4px;">Security Reminder</div>
            <div style="font-size: 11px; color: ${TEXT_MUTED}; line-height: 1.5;">
              Ticket Adda staff will NEVER call or ask you for your verification code. Never forward or share this email. If you did not request this, you can safely ignore it.
            </div>
          </div>
        </div>

        ${emailFooter(data.supportEmail, data.supportPhone)}
      </div>
    </body>
    </html>
  `;

  const text = `
TICKET ADDA - SECURE PASSCODE
=============================

Hello ${name},

Your official 6-digit verification code is: ${data.otpCode}

This code is valid for ${expiry} minutes.

Security Notice:
Ticket Adda representatives will NEVER ask for this code. Do not share it with anyone.

Need help? Contact ${data.supportEmail || 'contact@ticketadda.in'}
`;

  return { html, text };
}

/**
 * 2. Order Confirmation with Unified Gate QR Pass & Attendees Breakdown
 */
export function renderOrderConfirmationEmail(data: OrderConfirmationEmailData): { html: string; text: string } {
  const appUrl = data.appUrl || 'https://ticketadda.in';
  const totalCount = data.totalTicketsCount || data.tickets.length;

  // Resolve QR code source: CID inline attachment has highest rendering fidelity in email clients
  const qrImageSrc = data.masterQrCid
    ? `cid:${data.masterQrCid}`
    : data.masterQrDataUrl || data.tickets[0]?.qrCodeDataUrl || '';

  const passesBreakdownHtml = data.tickets
    .map(
      (t, idx) => `
      <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.06);">
        <td style="padding: 10px 8px; font-size: 12px; color: ${TEXT_MUTED}; font-weight: 700; width: 65px;">
          Pass #${idx + 1}
        </td>
        <td style="padding: 10px 8px; font-size: 13px; font-weight: 700; color: #FAF8F5;">
          ${t.attendeeName}
          <div style="font-size: 11px; color: ${BRAND_ORANGE}; font-weight: 600; margin-top: 2px;">${t.tierName}</div>
        </td>
        <td align="right" style="padding: 10px 8px; font-family: monospace; font-size: 12px; font-weight: 700; color: ${BRAND_ORANGE};">
          ${t.ticketCode}
          <div style="font-size: 10px; color: #25D366; font-weight: 600; margin-top: 2px;">&#10004; ADMITTED</div>
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Official Passes Confirmed — ${data.eventTitle}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${BRAND_DARK}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #FAF8F5;">
      <div style="max-width: 600px; margin: 24px auto; background-color: ${BRAND_SURFACE}; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 12px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.6);">
        ${emailHeader('&#10004; BOOKING CONFIRMED')}

        <div style="padding: 26px 24px;">
          <div style="font-size: 16px; font-weight: 700; color: #FAF8F5; margin-bottom: 6px;">
            Hi ${data.customerName},
          </div>
          <div style="font-size: 14px; color: ${TEXT_MUTED}; line-height: 1.6; margin-bottom: 22px;">
            Your booking is complete! Below is your official entry pass for <strong>${data.eventTitle}</strong>.
          </div>

          <!-- UNIFIED MASTER GATE ADMISSION PASS -->
          <div style="background: ${BRAND_CARD}; border: 2px solid ${BRAND_ORANGE}; border-radius: 12px; padding: 24px 20px; text-align: center; margin-bottom: 24px; box-shadow: 0 8px 30px rgba(255, 85, 0, 0.15);">
            <div style="font-size: 11px; text-transform: uppercase; color: ${BRAND_ORANGE}; font-weight: 800; letter-spacing: 2px; margin-bottom: 4px;">
              OFFICIAL GATE ENTRY PASS
            </div>
            <div style="font-size: 22px; font-weight: 900; color: #FFFFFF; margin-bottom: 16px; letter-spacing: 0.5px;">
              ${totalCount} ${totalCount > 1 ? 'PASSES' : 'PASS'} ADMITTED
            </div>

            <!-- EMBEDDED HIGH RESOLUTION QR CODE -->
            ${
              qrImageSrc
                ? `
            <div style="display: inline-block; padding: 12px; background: #FFFFFF; border-radius: 10px; margin-bottom: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
              <img src="${qrImageSrc}" width="180" height="180" alt="Gate Admission QR Pass" style="display: block; width: 180px; height: 180px; border: 0;" />
            </div>`
                : ''
            }

            <div style="font-family: monospace; font-size: 13px; font-weight: 700; color: #FAF8F5; margin-bottom: 6px;">
              Booking Reference: <span style="color: ${BRAND_ORANGE};">${data.orderNumber}</span>
            </div>

            <div style="font-size: 12px; color: #25D366; font-weight: 700; margin-bottom: 12px;">
              &#10004; SCAN ONCE AT TURNSTILE &bull; ADMITS ALL ${totalCount} ATTENDEES
            </div>

            <div style="font-size: 11px; color: ${TEXT_MUTED}; max-width: 440px; margin: 0 auto; line-height: 1.5; border-top: 1px dashed rgba(255, 255, 255, 0.12); padding-top: 10px;">
              Show this single QR pass at the entrance gate. It covers all <strong>${totalCount} ${totalCount > 1 ? 'tickets' : 'ticket'}</strong> under this booking without needing separate scans.
            </div>
          </div>

          <!-- EVENT DETAILS SUMMARY CARD -->
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 18px; margin-bottom: 24px;">
            <div style="font-size: 17px; font-weight: 800; color: #FAF8F5; margin-bottom: 12px;">
              ${data.eventTitle}
            </div>

            <table cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr>
                <td style="padding-bottom: 8px; font-size: 12px; color: ${TEXT_MUTED}; width: 110px;">Date &amp; Time:</td>
                <td style="padding-bottom: 8px; font-size: 13px; font-weight: 700; color: #FAF8F5;">${data.eventDate} ${data.eventTime ? `&bull; ${data.eventTime}` : ''}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 8px; font-size: 12px; color: ${TEXT_MUTED};">Venue:</td>
                <td style="padding-bottom: 8px; font-size: 13px; font-weight: 700; color: #FAF8F5;">${data.venueName}, ${data.venueAddress}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 8px; font-size: 12px; color: ${TEXT_MUTED};">Order Number:</td>
                <td style="padding-bottom: 8px; font-size: 13px; font-weight: 700; color: ${BRAND_ORANGE}; font-family: monospace;">${data.orderNumber}</td>
              </tr>
              <tr>
                <td style="padding-bottom: 8px; font-size: 12px; color: ${TEXT_MUTED};">Booked On:</td>
                <td style="padding-bottom: 8px; font-size: 13px; font-weight: 700; color: #FAF8F5;">${(data as any).bookingDate || new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</td>
              </tr>
              <tr>
                <td style="font-size: 12px; color: ${TEXT_MUTED};">Total Paid:</td>
                <td style="font-size: 15px; font-weight: 800; color: #25D366;">&#8377;${data.totalAmountRupees} (Paid &bull; Incl. GST)</td>
              </tr>
            </table>
          </div>

          <!-- ALL PASSES BREAKDOWN TABLE -->
          <div style="margin-bottom: 24px;">
            <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: ${TEXT_MUTED}; font-weight: 800; margin-bottom: 10px;">
              Passes Included in this Booking (${data.tickets.length})
            </div>

            <div style="background: ${BRAND_CARD}; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 6px 14px; overflow: hidden;">
              <table cellpadding="0" cellspacing="0" border="0" width="100%">
                ${passesBreakdownHtml}
              </table>
            </div>
          </div>

          <!-- ACTION BUTTON -->
          <div style="text-align: center; margin: 26px 0 14px 0;">
            <a href="${data.viewOrderUrl || `${appUrl}/my-tickets`}" style="display: inline-block; background: ${BRAND_ORANGE}; color: #FFFFFF; font-weight: 800; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-size: 14px; letter-spacing: 0.5px; box-shadow: 0 4px 20px rgba(255, 85, 0, 0.4);">
              VIEW PASSES IN TICKET ADDA
            </a>
          </div>

          <div style="font-size: 11px; color: #68645E; text-align: center; margin-top: 14px; line-height: 1.5;">
            Please carry a valid Government Photo ID matching the pass holder. Turnstiles accept either this digital pass on your mobile or a printed copy.
          </div>
        </div>

        ${emailFooter(data.supportEmail, data.supportPhone)}
      </div>
    </body>
    </html>
  `;

  const ticketLines = data.tickets
    .map((t, idx) => `Pass #${idx + 1}: ${t.attendeeName} | Tier: ${t.tierName} | Pass Code: ${t.ticketCode}`)
    .join('\n');

  const text = `
TICKET ADDA - BOOKING CONFIRMED
==============================

Hi ${data.customerName},

Your booking for ${data.eventTitle} is confirmed!

Order Number: ${data.orderNumber}
Total Paid: INR ${data.totalAmountRupees}
Date: ${data.eventDate}
Venue: ${data.venueName}, ${data.venueAddress}

YOUR PASSES (${data.tickets.length}):
-------------------------------------
${ticketLines}

View your digital passes anytime at:
${data.viewOrderUrl || `${appUrl}/my-tickets`}

Please carry a valid Photo ID to the venue.
Support: ${data.supportEmail || 'contact@ticketadda.in'}
`;

  return { html, text };
}

/**
 * 3. Refund Notice Template
 */
export function renderRefundEmail(data: RefundEmailData): { html: string; text: string } {
  const isProcessed = data.status === 'PROCESSED';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Refund Notice — Order ${data.orderNumber}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${BRAND_DARK}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #FAF8F5;">
      <div style="max-width: 580px; margin: 30px auto; background-color: ${BRAND_SURFACE}; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 12px; overflow: hidden;">
        ${emailHeader(isProcessed ? 'REFUND PROCESSED' : 'REFUND INITIATED')}

        <div style="padding: 30px 26px;">
          <div style="font-size: 16px; font-weight: 700; color: #FAF8F5; margin-bottom: 8px;">
            Hi ${data.customerName},
          </div>
          <div style="font-size: 14px; color: ${TEXT_MUTED}; line-height: 1.6; margin-bottom: 20px;">
            ${
              isProcessed
                ? `Your refund for <strong>${data.eventTitle}</strong> has been successfully processed by the payment gateway.`
                : `We have initiated a refund request for your order on <strong>${data.eventTitle}</strong>.`
            }
          </div>

          <div style="background: ${BRAND_CARD}; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 20px; margin-bottom: 22px;">
            <div style="font-size: 12px; color: ${TEXT_MUTED}; text-transform: uppercase;">Refund Amount</div>
            <div style="font-size: 24px; font-weight: 900; color: #25D366; margin: 4px 0 12px 0;">
              &#8377;${data.refundAmountRupees}
            </div>
            <div style="font-size: 12px; color: ${TEXT_MUTED};">Order Number: <strong style="color: #FAF8F5;">${data.orderNumber}</strong></div>
            ${data.reason ? `<div style="font-size: 12px; color: ${TEXT_MUTED}; margin-top: 4px;">Reason: ${data.reason}</div>` : ''}
            ${data.gatewayRefundId ? `<div style="font-size: 11px; color: #68645E; font-family: monospace; margin-top: 6px;">Ref ID: ${data.gatewayRefundId}</div>` : ''}
          </div>

          <div style="font-size: 12px; color: ${TEXT_MUTED}; line-height: 1.6;">
            The amount will reflect back into your original payment method (Bank / UPI / Card) within <strong>5 to 7 working days</strong>, depending on your bank's clearing cycle.
          </div>
        </div>

        ${emailFooter(data.supportEmail, data.supportPhone)}
      </div>
    </body>
    </html>
  `;

  const text = `
TICKET ADDA - REFUND NOTICE
===========================

Hi ${data.customerName},

${isProcessed ? 'Your refund has been processed.' : 'A refund has been initiated for your order.'}

Event: ${data.eventTitle}
Order: ${data.orderNumber}
Refund Amount: INR ${data.refundAmountRupees}
${data.reason ? `Reason: ${data.reason}` : ''}

Funds typically credit within 5-7 business days to your original payment method.

Support: ${data.supportEmail || 'contact@ticketadda.in'}
`;

  return { html, text };
}

/**
 * 4. Diagnostic Test Email
 */
export function renderTestEmail(data: TestEmailData): { html: string; text: string } {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Ticket Adda SMTP Diagnostic Test</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${BRAND_DARK}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #FAF8F5;">
      <div style="max-width: 580px; margin: 30px auto; background-color: ${BRAND_SURFACE}; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 12px; overflow: hidden;">
        ${emailHeader('&#10004; SMTP CONNECTION VERIFIED')}

        <div style="padding: 30px 26px;">
          <h2 style="font-size: 18px; font-weight: 800; color: #25D366; margin: 0 0 12px 0;">
            Hostinger Email SMTP Operational
          </h2>
          <p style="font-size: 14px; color: ${TEXT_MUTED}; line-height: 1.6; margin-bottom: 20px;">
            This is an official diagnostic test email dispatched from <strong>Ticket Adda</strong> via Hostinger SMTP (<code>${data.smtpHost}:${data.smtpPort}</code>).
          </p>

          <div style="background: ${BRAND_CARD}; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 18px; font-size: 13px; line-height: 1.6;">
            <div><strong>Recipient:</strong> ${data.recipient}</div>
            <div><strong>Dispatched At:</strong> ${data.timestamp}</div>
            <div><strong>SMTP Host:</strong> ${data.smtpHost}</div>
            <div><strong>SMTP Port:</strong> ${data.smtpPort} (SSL/TLS)</div>
            <div><strong>Sender Address:</strong> noreply@ticketadda.in</div>
          </div>
        </div>

        ${emailFooter(data.supportEmail, data.supportPhone)}
      </div>
    </body>
    </html>
  `;

  const text = `
TICKET ADDA - SMTP TEST VERIFIED
================================
Recipient: ${data.recipient}
Dispatched At: ${data.timestamp}
SMTP Host: ${data.smtpHost}:${data.smtpPort}
Sender: noreply@ticketadda.in
`;

  return { html, text };
}
