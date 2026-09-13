import crypto from 'crypto';
import QRCode from 'qrcode';

const QR_SECRET = process.env.QR_SECRET || 'ticketadda_default_qr_hmac_signing_key_2026';

export interface TicketQRPayload {
  tId: string;        // Ticket ID
  code: string;       // Ticket Code (e.g. TA-DAN-2026-X992)
  eId: string;        // Event ID
  type: string;       // Ticket tier name
  holder: string;     // Attendee name
  sig: string;        // HMAC signature
}

export interface OrderQRPayload {
  type: 'ORDER_PASS';
  orderNumber: string; // e.g. TA-2026-98124
  oId: string;         // Order ID
  eId: string;         // Event ID
  count: number;       // Number of tickets admitted under this pass (e.g. 1, 2, 10)
  holder: string;      // Primary customer name
  sig: string;         // Cryptographic HMAC signature
}

/**
 * Generates an HMAC-SHA256 signature for a ticket code & event ID
 */
export function generateTicketSignature(ticketCode: string, eventId: string): string {
  return crypto
    .createHmac('sha256', QR_SECRET)
    .update(`${ticketCode}:${eventId}`)
    .digest('hex');
}

/**
 * Validates the HMAC signature to detect forged / counterfeit ticket QR codes
 */
export function verifyTicketSignature(ticketCode: string, eventId: string, signature: string): boolean {
  const expected = generateTicketSignature(ticketCode, eventId);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Generates an HMAC-SHA256 signature for an entire order booking pass
 */
export function generateOrderSignature(orderNumber: string, eventId: string): string {
  return crypto
    .createHmac('sha256', QR_SECRET)
    .update(`ORDER:${orderNumber}:${eventId}`)
    .digest('hex');
}

/**
 * Validates the HMAC signature for an order booking pass
 */
export function verifyOrderSignature(orderNumber: string, eventId: string, signature: string): boolean {
  const expected = generateOrderSignature(orderNumber, eventId);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Generates a high-contrast QR code as a base64 Data URL
 */
export async function generateQrDataUrl(payload: any): Promise<string> {
  const jsonString = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return QRCode.toDataURL(jsonString, {
    errorCorrectionLevel: 'M',
    margin: 2,
    color: {
      dark: '#08090C',
      light: '#FFFFFF',
    },
    width: 320,
  });
}

/**
 * Generates a high-contrast QR code as a raw binary PNG Buffer for inline email CID embedding
 */
export async function generateQrPngBuffer(payload: any): Promise<Buffer> {
  const jsonString = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return QRCode.toBuffer(jsonString, {
    errorCorrectionLevel: 'M',
    margin: 2,
    color: {
      dark: '#08090C',
      light: '#FFFFFF',
    },
    width: 360,
  });
}
