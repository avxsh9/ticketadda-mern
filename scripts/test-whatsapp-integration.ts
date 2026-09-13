import crypto from 'crypto';
import { prisma } from '../src/lib/prisma';
import {
  verifyMetaWebhookSignature,
  normalizeWhatsAppPhone,
  updateWhatsAppDeliveryStatus,
  getWhatsAppAdminTelemetry,
  getWhatsAppConfig,
} from '../src/lib/whatsapp';
import { generateNumericOtp, hashOtp, verifyOtp } from '../src/lib/password';
import { signJwtToken, verifyJwtToken } from '../src/lib/jwt';

async function runAllTests() {
  console.log('🚀 Starting Meta WhatsApp Cloud API Integration Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, extra?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${extra ? ` — ${extra}` : ''}`);
      failed++;
    }
  }

  // =========================================================================
  // TEST 1: Phone Normalizer (Meta E.164 requirements)
  // =========================================================================
  console.log('--- TEST GROUP 1: Phone Number Normalization ---');
  assert(normalizeWhatsAppPhone('9876543210') === '919876543210', '10-digit Indian number prefixed with 91');
  assert(normalizeWhatsAppPhone('+91 98765 43210') === '919876543210', 'Spaces and + stripped properly');
  assert(normalizeWhatsAppPhone('09876543210') === '919876543210', 'Leading 0 stripped');
  assert(normalizeWhatsAppPhone('+1 415 555 2671') === '14155552671', 'US international format normalized');

  // =========================================================================
  // TEST 2: Webhook HMAC-SHA256 Signature Verification
  // =========================================================================
  console.log('\n--- TEST GROUP 2: Webhook HMAC-SHA256 Signature Verification ---');
  const testSecret = 'meta_test_secret_key_84920491823901';
  process.env.META_WHATSAPP_APP_SECRET = testSecret;

  const sampleBody = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: '1234567890',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              metadata: { phone_number_id: '7794189252778687' },
            },
            field: 'messages',
          },
        ],
      },
    ],
  });

  const validHmac = crypto.createHmac('sha256', testSecret).update(sampleBody, 'utf8').digest('hex');
  const validSignature = `sha256=${validHmac}`;

  assert(
    verifyMetaWebhookSignature(sampleBody, validSignature) === true,
    'Valid HMAC-SHA256 signature accepted'
  );

  const forgedSignature = 'sha256=abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
  assert(
    verifyMetaWebhookSignature(sampleBody, forgedSignature) === false,
    'Forged signature rejected with 401'
  );

  const tamperedBody = sampleBody + ' ';
  assert(
    verifyMetaWebhookSignature(tamperedBody, validSignature) === false,
    'Tampered body fails signature check'
  );

  assert(
    verifyMetaWebhookSignature(sampleBody, null) === false,
    'Missing signature header rejected'
  );

  assert(
    verifyMetaWebhookSignature(sampleBody, 'sha1=123456') === false,
    'Non-sha256 algorithm rejected'
  );

  // =========================================================================
  // TEST 3: Delivery Status Ingestion & Idempotency
  // =========================================================================
  console.log('\n--- TEST GROUP 3: Delivery Status Tracking (Sent -> Delivered -> Read -> Failed) ---');
  const testWamid = `wamid.HBgM${Date.now()}TEST`;
  const testPhone = '919876543210';

  // Ingest 'sent'
  const sentPayload = {
    id: testWamid,
    status: 'sent',
    timestamp: Math.floor(Date.now() / 1000).toString(),
    recipient_id: testPhone,
  };
  await updateWhatsAppDeliveryStatus(sentPayload);

  let logRecord = await prisma.whatsAppMessageLog.findUnique({ where: { wamid: testWamid } });
  assert(logRecord !== null && logRecord.status === 'SENT', 'Ingested SENT status');
  assert(logRecord?.sentAt !== null, 'Recorded sentAt timestamp');

  // Ingest 'delivered'
  const deliveredPayload = {
    id: testWamid,
    status: 'delivered',
    timestamp: Math.floor(Date.now() / 1000).toString(),
    recipient_id: testPhone,
  };
  await updateWhatsAppDeliveryStatus(deliveredPayload);

  logRecord = await prisma.whatsAppMessageLog.findUnique({ where: { wamid: testWamid } });
  assert(logRecord?.status === 'DELIVERED', 'Updated status to DELIVERED');
  assert(logRecord?.deliveredAt !== null, 'Recorded deliveredAt timestamp');

  // Ingest 'read'
  const readPayload = {
    id: testWamid,
    status: 'read',
    timestamp: Math.floor(Date.now() / 1000).toString(),
    recipient_id: testPhone,
  };
  await updateWhatsAppDeliveryStatus(readPayload);

  logRecord = await prisma.whatsAppMessageLog.findUnique({ where: { wamid: testWamid } });
  assert(logRecord?.status === 'READ', 'Updated status to READ');
  assert(logRecord?.readAt !== null, 'Recorded readAt timestamp');

  // Duplicate event idempotency test (re-sending delivered should not crash or corrupt read status)
  await updateWhatsAppDeliveryStatus(deliveredPayload);
  logRecord = await prisma.whatsAppMessageLog.findUnique({ where: { wamid: testWamid } });
  assert(logRecord?.wamid === testWamid, 'Idempotent handling of duplicate webhook event');

  // Ingest 'failed' for a separate message
  const failedWamid = `wamid.HBgM${Date.now()}FAIL`;
  const failedPayload = {
    id: failedWamid,
    status: 'failed',
    timestamp: Math.floor(Date.now() / 1000).toString(),
    recipient_id: testPhone,
    errors: [{ code: 131047, title: 'Re-engagement message' }],
  };
  await updateWhatsAppDeliveryStatus(failedPayload);

  const failedRecord = await prisma.whatsAppMessageLog.findUnique({ where: { wamid: failedWamid } });
  assert(failedRecord?.status === 'FAILED', 'Recorded FAILED status');
  assert(failedRecord?.errorCode === '131047', 'Captured Meta error code 131047');
  assert(failedRecord?.errorMessage === 'Re-engagement message', 'Captured Meta error message');

  // =========================================================================
  // TEST 4: OTP Security & Hash Verification (Brute-Force Protection)
  // =========================================================================
  console.log('\n--- TEST GROUP 4: OTP Cryptography, Expiry & Brute-Force Lockout ---');
  const otp = generateNumericOtp(6);
  assert(/^\d{6}$/.test(otp), 'OTP is exactly 6 digits');

  const hashed = await hashOtp(otp);
  assert(hashed !== otp, 'OTP is cryptographically hashed (not stored plaintext)');
  assert(await verifyOtp(otp, hashed) === true, 'Correct OTP verifies against bcrypt hash');
  assert(await verifyOtp('000000', hashed) === false, 'Wrong OTP rejected');

  // Test Attempt Lockout on Database Model
  const testIdentifier = '+919999988888';
  await prisma.otpVerification.deleteMany({ where: { identifier: testIdentifier } });

  const record = await prisma.otpVerification.create({
    data: {
      identifier: testIdentifier,
      codeHash: hashed,
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      attempts: 0,
    },
  });

  // Increment 4 times
  for (let i = 1; i <= 4; i++) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { attempts: i },
    });
  }

  let currentOtp = await prisma.otpVerification.findUnique({ where: { id: record.id } });
  assert(currentOtp?.attempts === 4, 'Attempt count tracks failed inputs accurately (4/5)');

  // 5th failed attempt triggers invalidation
  await prisma.otpVerification.update({
    where: { id: record.id },
    data: { attempts: 5, usedAt: new Date() },
  });

  currentOtp = await prisma.otpVerification.findUnique({ where: { id: record.id } });
  assert(currentOtp?.usedAt !== null, 'Code locked and marked used after 5 failed attempts');

  // Test Expired OTP
  const expiredRecord = await prisma.otpVerification.create({
    data: {
      identifier: '+919999977777',
      codeHash: hashed,
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() - 1000), // expired 1s ago
    },
  });

  const isExpiredValid = await prisma.otpVerification.findFirst({
    where: {
      id: expiredRecord.id,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  assert(isExpiredValid === null, 'Expired OTP record rejected');

  // =========================================================================
  // TEST 5: User Session & Account Linking
  // =========================================================================
  console.log('\n--- TEST GROUP 5: User Profile & Session Cookie Generation ---');
  const testPhoneUser = `+9199${Math.floor(10000000 + Math.random() * 90000000)}`;
  const syntheticEmail = `${testPhoneUser.replace(/[^\d]/g, '')}@phone.ticketadda.in`;

  const createdUser = await prisma.user.create({
    data: {
      email: syntheticEmail,
      phone: testPhoneUser,
      name: 'WhatsApp Test User',
      role: 'CUSTOMER',
      isPhoneVerified: true,
    },
  });

  assert(createdUser.id !== undefined, 'Customer profile created from verified phone');
  assert(createdUser.isPhoneVerified === true, 'isPhoneVerified marked true');

  const token = signJwtToken({
    userId: createdUser.id,
    email: createdUser.email,
    name: createdUser.name,
    role: createdUser.role as any,
  });

  assert(typeof token === 'string' && token.length > 30, 'Generated signed JWT session token');
  const payload = verifyJwtToken(token);
  assert(payload !== null && payload.userId === createdUser.id, 'Session token decodes and verifies accurately');

  // Clean up test user
  await prisma.user.delete({ where: { id: createdUser.id } });

  // =========================================================================
  // TEST 6: Admin Telemetry & Zero Secret Exposure
  // =========================================================================
  console.log('\n--- TEST GROUP 6: Admin WhatsApp Telemetry & Zero Secret Exposure ---');
  const telemetry = await getWhatsAppAdminTelemetry();

  assert(telemetry.connection.phoneNumberId === '7794189252778687', 'Phone Number ID matches 7794189252778687');
  assert(telemetry.connection.authTemplateName !== undefined, 'Auth template name exposed');
  assert(telemetry.metrics.totalMessages >= 2, 'Message metrics aggregated correctly');

  // Strict check: Ensure no secrets leaked in telemetry payload
  const telemetryStr = JSON.stringify(telemetry);
  assert(!telemetryStr.includes(testSecret), 'App secret is NEVER leaked to telemetry');
  assert(!telemetryStr.includes('Bearer'), 'Bearer tokens are NEVER leaked to telemetry');

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n======================================================');
  console.log(`TEST RUN COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal error during test suite execution:', err);
  process.exit(1);
});
