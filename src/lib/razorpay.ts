import crypto from 'crypto';

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const ENABLE_MOCK = process.env.ENABLE_MOCK_PAYMENTS === 'true';

export interface RazorpayOrderParams {
  amountInPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  isMock?: boolean;
}

/**
 * Creates a Razorpay payment order
 */
export async function createRazorpayOrder(params: RazorpayOrderParams): Promise<RazorpayOrderResponse> {
  const isConfigured =
    RAZORPAY_KEY_ID &&
    RAZORPAY_KEY_SECRET &&
    !RAZORPAY_KEY_ID.includes('placeholder') &&
    !RAZORPAY_KEY_SECRET.includes('placeholder');

  if (!isConfigured) {
    if (ENABLE_MOCK) {
      const mockOrderId = `order_mock_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      return {
        id: mockOrderId,
        amount: params.amountInPaise,
        currency: params.currency || 'INR',
        receipt: params.receipt,
        status: 'created',
        isMock: true,
      };
    }
    throw new Error('Razorpay credentials are not configured in environment variables.');
  }

  // Real Razorpay API invocation
  const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount: params.amountInPaise,
      currency: params.currency || 'INR',
      receipt: params.receipt,
      notes: params.notes,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Razorpay Order Creation Failed: ${res.status} ${errorText}`);
  }

  return res.json();
}

/**
 * Verifies Razorpay payment signature
 */
export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  if (orderId.startsWith('order_mock_') && ENABLE_MOCK) {
    return signature.startsWith('mock_sig_') || signature.length > 0;
  }

  if (!RAZORPAY_KEY_SECRET || RAZORPAY_KEY_SECRET.includes('placeholder')) {
    return false;
  }

  const generatedSignature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(generatedSignature), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Verifies incoming Razorpay Webhook signature
 */
export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  if (!RAZORPAY_WEBHOOK_SECRET || RAZORPAY_WEBHOOK_SECRET.includes('placeholder')) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
  } catch {
    return false;
  }
}
