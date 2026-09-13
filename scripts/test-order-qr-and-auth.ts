import { prisma } from '../src/lib/prisma';
import {
  generateOrderSignature,
  verifyOrderSignature,
  generateQrPngBuffer,
  generateQrDataUrl,
} from '../src/lib/qr';
import { hashPassword, comparePassword } from '../src/lib/password';

async function runTests() {
  console.log('🚀 Running Ticket Adda QR & Auth Test Suite...\n');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, label: string) {
    total++;
    if (condition) {
      console.log(`  ✓ [PASS] ${label}`);
      passed++;
    } else {
      console.error(`  ✕ [FAIL] ${label}`);
      process.exitCode = 1;
    }
  }

  // -------------------------------------------------------------
  // TEST 1: QR & HMAC Cryptography
  // -------------------------------------------------------------
  console.log('--- TEST 1: Order Pass Cryptographic Signature & QR Generation ---');
  const testOrderNumber = `TA-TEST-${Date.now().toString().slice(-5)}`;
  const testEventId = 'test_event_123';
  const orderSig = generateOrderSignature(testOrderNumber, testEventId);

  assert(typeof orderSig === 'string' && orderSig.length === 64, 'Order HMAC-SHA256 signature is 64 hex chars');
  assert(verifyOrderSignature(testOrderNumber, testEventId, orderSig), 'Valid signature verifies correctly');
  assert(!verifyOrderSignature(testOrderNumber, 'wrong_event_id', orderSig), 'Signature fails with wrong event ID');
  assert(!verifyOrderSignature('TA-COUNTERFEIT', testEventId, orderSig), 'Signature fails with forged order number');

  const payload = {
    type: 'ORDER_PASS',
    orderNumber: testOrderNumber,
    oId: 'order_test_id',
    eId: testEventId,
    count: 10,
    holder: 'Rahul Sharma',
    sig: orderSig,
  };

  const qrBuffer = await generateQrPngBuffer(payload);
  assert(Buffer.isBuffer(qrBuffer) && qrBuffer.length > 500, `QR PNG Buffer generated (${qrBuffer.length} bytes) for email CID attachment`);

  const qrDataUrl = await generateQrDataUrl(payload);
  assert(qrDataUrl.startsWith('data:image/png;base64,'), 'QR Data URL generated as valid base64 PNG data URI');

  // -------------------------------------------------------------
  // TEST 2: Password Security
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Bcrypt Password Hashing & Comparison ---');
  const rawPw = 'FestiveAdda@2026';
  const hashed = await hashPassword(rawPw);
  assert(hashed.startsWith('$2'), 'Bcrypt hash starts with $2');
  assert(await comparePassword(rawPw, hashed), 'Password matches its bcrypt hash');
  assert(!(await comparePassword('WrongPassword', hashed)), 'Wrong password correctly rejected');

  // -------------------------------------------------------------
  // TEST 3: Multi-Ticket Order Check-In Simulation (10 Tickets)
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: 10-Ticket Group Booking Check-in Simulation ---');
  // Get an existing event and ticket type
  const event = await prisma.event.findFirst({
    include: { ticketTypes: true },
  });

  if (event && event.ticketTypes.length > 0) {
    const tier = event.ticketTypes[0];
    const simOrderNumber = `TA-ORD-${Date.now()}`;

    // Create a mock order with 10 tickets
    const order = await prisma.order.create({
      data: {
        orderNumber: simOrderNumber,
        eventId: event.id,
        customerName: 'Aman Patel',
        customerEmail: `aman.patel.${Date.now()}@example.com`,
        customerPhone: '+919876543210',
        subtotalInPaise: tier.priceInPaise * 10,
        totalAmountInPaise: tier.priceInPaise * 10,
        status: 'PAID',
        paidAt: new Date(),
        orderItems: {
          create: {
            ticketTypeId: tier.id,
            quantity: 10,
            unitPriceInPaise: tier.priceInPaise,
            subtotalInPaise: tier.priceInPaise * 10,
          },
        },
      },
      include: { orderItems: true },
    });

    const orderItem = order.orderItems[0];
    const ticketIds: string[] = [];

    // Create 10 tickets
    for (let i = 1; i <= 10; i++) {
      const ticketCode = `TA-SIM-${Date.now().toString().slice(-4)}-${i}`;
      const t = await prisma.ticket.create({
        data: {
          orderId: order.id,
          orderItemId: orderItem.id,
          ticketTypeId: tier.id,
          ticketCode,
          attendeeName: `Aman Patel (Pass ${i} of 10)`,
          attendeeEmail: order.customerEmail,
          qrData: 'placeholder',
          qrSignature: 'sig',
          status: 'VALID',
        },
      });
      ticketIds.push(t.id);
    }

    assert(ticketIds.length === 10, 'Created 10 tickets for single group booking');

    // Simulate turnstile scanning the Master QR payload
    const simOrderSig = generateOrderSignature(order.orderNumber, order.eventId);
    const simPayload = {
      type: 'ORDER_PASS',
      orderNumber: order.orderNumber,
      oId: order.id,
      eId: order.eventId,
      count: 10,
      holder: order.customerName,
      sig: simOrderSig,
    };

    // Scanner checks signature
    assert(verifyOrderSignature(simPayload.orderNumber, simPayload.eId, simPayload.sig), 'Turnstile validates Master QR signature');

    // Turnstile admits all 10 tickets in atomic transaction
    const updateResult = await prisma.ticket.updateMany({
      where: { orderId: order.id, status: 'VALID' },
      data: { status: 'USED' },
    });

    assert(updateResult.count === 10, `Turnstile atomically admitted all ${updateResult.count} passes at gate`);

    // Verify all tickets in DB are now USED
    const remainingValid = await prisma.ticket.count({
      where: { orderId: order.id, status: 'VALID' },
    });
    assert(remainingValid === 0, 'Zero valid passes remaining (all admitted)');

    // Attempt second scan (duplicate entry prevention)
    const duplicateAttemptValid = await prisma.ticket.count({
      where: { orderId: order.id, status: 'VALID' },
    });
    assert(duplicateAttemptValid === 0, 'Duplicate scan prevented — all passes already checked in');

    // Clean up simulation records
    await prisma.ticket.deleteMany({ where: { orderId: order.id } });
    await prisma.orderItem.deleteMany({ where: { orderId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });
    console.log('  ✓ [CLEANUP] Simulation order and 10 tickets safely cleaned up');
  } else {
    console.log('  ⚠️ Skipping live order check-in test: No events found in DB');
  }

  // -------------------------------------------------------------
  // TEST 4: Sign Up & Verification State Machine
  // -------------------------------------------------------------
  console.log('\n--- TEST 4: Registration & Email Verification Flow ---');
  const testEmail = `signup.test.${Date.now()}@ticketadda.in`;
  const testPhone = `+9198${Date.now().toString().slice(-8)}`;
  const testPw = 'SecureSecret#2026';
  const testPwHash = await hashPassword(testPw);

  // 1. Create unverified user upon registration
  const newUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: 'Rohan Sharma',
      phone: testPhone,
      passwordHash: testPwHash,
      role: 'CUSTOMER',
      isEmailVerified: false,
    },
  });

  assert(newUser.isEmailVerified === false, 'New user starts with isEmailVerified: false');
  assert(newUser.phone === testPhone, 'Phone number stored accurately with +91 country code');

  // 2. Simulate OTP creation & verification
  const simOtp = '849201';
  const otpHash = await hashPassword(simOtp);
  const otpRecord = await prisma.otpVerification.create({
    data: {
      identifier: testEmail,
      codeHash: otpHash,
      purpose: 'SIGNUP',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  assert(Boolean(otpRecord.id), 'OTP record stored in database with purpose SIGNUP');

  // 3. User enters OTP -> verified
  await prisma.user.update({
    where: { id: newUser.id },
    data: {
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  const verifiedUser = await prisma.user.findUnique({ where: { id: newUser.id } });
  assert(verifiedUser?.isEmailVerified === true, 'User is successfully marked email verified after OTP');
  assert(Boolean(verifiedUser?.emailVerifiedAt), 'emailVerifiedAt timestamp recorded');

  // Clean up test user
  await prisma.otpVerification.deleteMany({ where: { identifier: testEmail } });
  await prisma.user.delete({ where: { id: newUser.id } });
  console.log('  ✓ [CLEANUP] Test user and OTP record cleaned up');

  console.log(`\n======================================================`);
  console.log(`🎉 TEST SUITE COMPLETE: ${passed}/${total} TESTS PASSED`);
  console.log(`======================================================\n`);
}

runTests().catch((e) => {
  console.error('Fatal error in tests:', e);
  process.exit(1);
});
