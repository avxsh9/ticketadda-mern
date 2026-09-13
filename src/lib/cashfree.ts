import crypto from 'crypto';

const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID;
const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY;
const CASHFREE_ENV = (process.env.CASHFREE_ENV || 'TEST').toUpperCase();

// Cashfree PG API Version
const CASHFREE_API_VERSION = '2023-08-01';

/**
 * Returns the appropriate Cashfree PG Base URL based on environment
 */
export function getCashfreeBaseUrl(): string {
  if (CASHFREE_ENV === 'PRODUCTION' || CASHFREE_ENV === 'PROD') {
    return 'https://api.cashfree.com/pg';
  }
  return 'https://sandbox.cashfree.com/pg';
}

/**
 * Standard headers for Cashfree API requests
 */
function getCashfreeHeaders(): Record<string, string> {
  if (!CASHFREE_APP_ID || !CASHFREE_SECRET_KEY) {
    throw new Error('Cashfree credentials (CASHFREE_APP_ID and CASHFREE_SECRET_KEY) are not configured.');
  }

  return {
    'Content-Type': 'application/json',
    'x-client-id': CASHFREE_APP_ID,
    'x-client-secret': CASHFREE_SECRET_KEY,
    'x-api-version': CASHFREE_API_VERSION,
  };
}

export interface CreateCashfreeOrderParams {
  orderId: string;
  amountInPaise: number;
  currency?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerId?: string;
  returnUrl: string;
  notifyUrl?: string;
  note?: string;
}

export interface CashfreeOrderResponse {
  cfOrderId: string;
  orderId: string;
  paymentSessionId: string;
  orderStatus: string;
  orderAmount: number;
  orderCurrency: string;
  rawResponse: any;
}

/**
 * Creates an order session on Cashfree Payment Gateway
 */
export async function createCashfreeOrderSession(params: CreateCashfreeOrderParams): Promise<CashfreeOrderResponse> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  // Convert paise to Indian Rupees with 2 decimal precision (e.g. 20000 -> 200.00)
  const orderAmount = Number((params.amountInPaise / 100).toFixed(2));

  // Clean phone number (Cashfree expects 10 digits without +91 or standard phone format)
  let cleanPhone = params.customerPhone.replace(/[^\d]/g, '');
  if (cleanPhone.length > 10) {
    cleanPhone = cleanPhone.slice(-10);
  }
  if (cleanPhone.length < 10) {
    cleanPhone = '9876543210'; // Safe fallback for validation
  }

  const payload = {
    order_id: params.orderId,
    order_amount: orderAmount,
    order_currency: params.currency || 'INR',
    customer_details: {
      customer_id: params.customerId || `cust_${params.orderId}`,
      customer_name: params.customerName || 'Ticket Adda Attendee',
      customer_email: params.customerEmail || 'customer@ticketadda.in',
      customer_phone: cleanPhone,
    },
    order_meta: {
      return_url: params.returnUrl,
      notify_url: params.notifyUrl || undefined,
      payment_methods: null,
    },
    order_note: params.note || 'Ticket Adda Event Booking',
  };

  const response = await fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const responseData = await response.json();

  if (!response.ok) {
    const errorMsg = responseData.message || responseData.error || 'Failed to create Cashfree order session';
    console.error('Cashfree Create Order Error:', response.status, responseData);
    throw new Error(`Cashfree Order Creation Failed (${response.status}): ${errorMsg}`);
  }

  return {
    cfOrderId: String(responseData.cf_order_id),
    orderId: responseData.order_id,
    paymentSessionId: responseData.payment_session_id,
    orderStatus: responseData.order_status,
    orderAmount: responseData.order_amount,
    orderCurrency: responseData.order_currency,
    rawResponse: responseData,
  };
}

/**
 * Retrieves the authoritative server-side order details from Cashfree
 */
export async function getCashfreeOrder(orderId: string): Promise<any> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Failed to fetch Cashfree order (${response.status}): ${errorData.message || 'Unknown error'}`);
  }

  return response.json();
}

/**
 * Retrieves payment attempts for a given Cashfree order
 */
export async function getCashfreeOrderPayments(orderId: string): Promise<any[]> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    return [];
  }

  const payments = await response.json();
  return Array.isArray(payments) ? payments : [];
}

/**
 * Validates Cashfree Webhook Signature using HMAC-SHA256 according to PG v2023-08-01
 * 
 * Signature is computed from: timestamp + rawBody using CASHFREE_SECRET_KEY, base64 encoded
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  signature: string,
  timestamp: string
): boolean {
  if (!CASHFREE_SECRET_KEY || !signature || !timestamp) {
    return false;
  }

  try {
    const signaturePayload = `${timestamp}${rawBody}`;
    const expectedSignature = crypto
      .createHmac('sha256', CASHFREE_SECRET_KEY)
      .update(signaturePayload)
      .digest('base64');

    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'utf8'),
      Buffer.from(signature, 'utf8')
    );
  } catch (err) {
    console.error('Error verifying Cashfree webhook signature:', err);
    return false;
  }
}

export interface CashfreeRefundParams {
  orderId: string;
  refundAmountInPaise: number;
  refundId: string;
  reason?: string;
}

/**
 * Initiates a server-side refund through Cashfree
 */
export async function createCashfreeRefund(params: CashfreeRefundParams): Promise<any> {
  const baseUrl = getCashfreeBaseUrl();
  const headers = getCashfreeHeaders();

  const refundAmount = Number((params.refundAmountInPaise / 100).toFixed(2));

  const payload = {
    refund_amount: refundAmount,
    refund_id: params.refundId,
    refund_note: params.reason || 'Ticket cancellation / Refund by Admin',
    refund_speed: 'STANDARD',
  };

  const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(params.orderId)}/refunds`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const responseData = await response.json();

  if (!response.ok) {
    const msg = responseData.message || 'Failed to process Cashfree refund';
    throw new Error(`Cashfree Refund Failed (${response.status}): ${msg}`);
  }

  return responseData;
}
