/**
 * Automated Verification Suite for Hostinger Email SMTP Integration.
 *
 * Tests:
 * 1. Configuration & Security (No password leakage in logs/telemetry)
 * 2. High-Deliverability Template Rendering (HTML + Plain-Text)
 * 3. Idempotency Guard (Prevents duplicate order emails on webhook retries)
 * 4. Graceful Fallback & Connection Health Verification
 */

import { getSmtpConfig, verifySmtpConnection, sendEmail, sendOtpEmail } from '../src/lib/email';
import {
  renderOtpEmail,
  renderOrderConfirmationEmail,
  renderRefundEmail,
  renderTestEmail,
} from '../src/lib/email-templates';
import { prisma } from '../src/lib/prisma';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
  }
}

async function runTests() {
  console.log('\n=============================================================');
  console.log('🧪 RUNNING HOSTINGER EMAIL SMTP INTEGRATION TEST SUITE');
  console.log('=============================================================\n');

  // ---------------------------------------------------------------------------
  // TEST GROUP 1: Configuration & Security
  // ---------------------------------------------------------------------------
  console.log('1. Configuration & Zero Password Leakage Verification:');
  const config = getSmtpConfig();
  assert(config.host === 'smtp.hostinger.com', 'Host is smtp.hostinger.com');
  assert(config.port === 465 || config.port === 587, 'Port is configured for 465 (SSL) or 587 (TLS)');
  assert(config.user === 'noreply@ticketadda.in', 'User is noreply@ticketadda.in');
  assert(config.fromHeader.includes('Ticket Adda'), 'Sender name includes Ticket Adda');
  assert(config.fromHeader.includes('noreply@ticketadda.in'), 'Sender email includes noreply@ticketadda.in');

  // Verify health check never returns the password
  const health = await verifySmtpConnection();
  assert(typeof (health as any).pass === 'undefined', 'verifySmtpConnection does NOT leak pass property');
  assert(typeof (health as any).password === 'undefined', 'verifySmtpConnection does NOT leak password property');
  assert(health.host === 'smtp.hostinger.com', 'Health check reports correct host');
  assert(health.user === 'noreply@ticketadda.in', 'Health check reports correct user');

  // ---------------------------------------------------------------------------
  // TEST GROUP 2: Email Template Rendering
  // ---------------------------------------------------------------------------
  console.log('\n2. Email Templates Deliverability & HTML/Text Structure:');

  // OTP Email
  const otpRender = renderOtpEmail({
    otpCode: '789123',
    expiryMinutes: 10,
    supportEmail: 'contact@ticketadda.in',
  });
  assert(otpRender.html.includes('789123'), 'renderOtpEmail HTML contains 6-digit code');
  assert(otpRender.html.includes('Ticket Adda'), 'renderOtpEmail HTML has Ticket Adda branding');
  assert(otpRender.text.includes('789123'), 'renderOtpEmail Text fallback contains 6-digit code');
  assert(otpRender.html.includes('10 minutes'), 'renderOtpEmail displays expiry window');

  // Order Confirmation Email
  const orderRender = renderOrderConfirmationEmail({
    customerName: 'Rahul Verma',
    orderNumber: 'ORD-TEST-999',
    eventTitle: 'Sunburn Arena 2026',
    eventDate: 'Saturday, 28 Nov 2026',
    eventTime: '06:00 PM IST',
    venueName: 'Bhartiya Mall Arena',
    venueAddress: 'Thanisandra Main Rd, Bengaluru',
    tickets: [
      {
        ticketCode: 'TKT-999-VIP-1',
        tierName: 'VIP Pass',
        attendeeName: 'Rahul Verma',
        qrCodeDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      },
    ],
    totalAmountRupees: '4,500.00',
    supportEmail: 'contact@ticketadda.in',
  });
  assert(orderRender.html.includes('ORD-TEST-999'), 'Order email HTML contains order number');
  assert(orderRender.html.includes('Sunburn Arena 2026'), 'Order email HTML contains event title');
  assert(orderRender.html.includes('TKT-999-VIP-1'), 'Order email HTML contains ticket pass identifier');
  assert(orderRender.html.includes('data:image/png;base64,'), 'Order email embeds gate pass QR code');
  assert(orderRender.text.includes('ORD-TEST-999'), 'Order email plain-text contains order details');

  // Refund Email
  const refundRender = renderRefundEmail({
    customerName: 'Rahul Verma',
    orderNumber: 'ORD-TEST-999',
    eventTitle: 'Sunburn Arena 2026',
    refundAmountRupees: '4,500.00',
    reason: 'Customer requested cancellation',
    status: 'PROCESSED',
    supportEmail: 'contact@ticketadda.in',
  });
  assert(refundRender.html.includes('4,500.00'), 'Refund email contains correct rupee refund amount');
  assert(refundRender.html.includes('PROCESSED'), 'Refund email renders PROCESSED badge');
  assert(refundRender.text.includes('Customer requested cancellation'), 'Refund email plain-text contains cancellation reason');

  // Diagnostic Test Email
  const testRender = renderTestEmail({
    recipient: 'test@example.com',
    timestamp: '13 Sep 2026 15:30 IST',
    smtpHost: 'smtp.hostinger.com',
    smtpPort: 465,
  });
  assert(testRender.html.includes('smtp.hostinger.com'), 'Test email contains hostinger host');
  assert(testRender.html.includes('465'), 'Test email contains port 465');

  // ---------------------------------------------------------------------------
  // TEST GROUP 3: Idempotency & Duplicate Prevention
  // ---------------------------------------------------------------------------
  console.log('\n3. Database Idempotency Guard:');
  const testOrderId = `test_order_idempotency_${Date.now()}`;

  // First dispatch: simulate recording SENT order confirmation
  await prisma.notification.create({
    data: {
      type: 'EMAIL',
      recipient: 'rahul@example.com',
      content: '<p>Order Confirmation</p>',
      template: 'ORDER_CONFIRMATION',
      provider: 'HOSTINGER_SMTP',
      providerMessageId: `msg_${Date.now()}`,
      status: 'SENT',
      orderId: testOrderId,
      metadata: JSON.stringify({ recipient: 'rahul@example.com' }),
    },
  });

  // Attempt second send with identical orderId & template
  const duplicateAttempt = await sendEmail({
    to: 'rahul@example.com',
    subject: 'Duplicate Test',
    html: '<p>Duplicate check</p>',
    orderId: testOrderId,
    template: 'ORDER_CONFIRMATION',
  });

  assert(duplicateAttempt.success === true, 'Duplicate call returns success');
  assert(duplicateAttempt.skipped === true, 'Duplicate call flagged as skipped');

  // Clean up test record
  await prisma.notification.deleteMany({
    where: { orderId: testOrderId },
  });

  // ---------------------------------------------------------------------------
  // TEST GROUP 4: Dispatch in Dev/Mock Mode & Error Handling
  // ---------------------------------------------------------------------------
  console.log('\n4. Dispatch Safety & Error Resilience:');
  const testOtpResult = await sendOtpEmail('developer@ticketadda.in', '987654');
  assert(testOtpResult.success === true, 'sendOtpEmail executes safely without uncaught exceptions');

  // Verify notification was logged in DB
  const loggedNotif = await prisma.notification.findFirst({
    where: { template: 'EMAIL_OTP' },
    orderBy: { createdAt: 'desc' },
  });
  assert(loggedNotif !== null, 'Notification record logged in database');
  if (loggedNotif) {
    assert(loggedNotif.type === 'EMAIL', 'Notification type is EMAIL');
    assert(loggedNotif.template === 'EMAIL_OTP', 'Notification template is EMAIL_OTP');
  }

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------
  console.log('\n=============================================================');
  console.log(`🎉 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log('=============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
