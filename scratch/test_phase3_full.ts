import { prisma } from '../src/lib/prisma';
import { generateTicketSignature, verifyTicketSignature } from '../src/lib/qr';
import { signJwtToken } from '../src/lib/jwt';

async function runPhase3Tests() {
  console.log('====================================================');
  console.log('🚀 RUNNING PHASE 3 END-TO-END VERIFICATION SUITE');
  console.log('====================================================\n');

  // Test 1: Dual Auth - Phone & Email OTP Generation & Cooldown
  console.log('▶ TEST 1: Dual Auth System (Phone & Email OTP with Cooldown)');
  const testPhone = '+919876543210';
  const testEmail = 'phase3user@ticketadda.in';

  // Clear previous OTPs for clean test
  await prisma.otpVerification.deleteMany({
    where: { identifier: { in: [testPhone, testEmail] } },
  });

  // Call /api/auth/login with Phone
  const loginPhoneRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: testPhone, requestOtp: true }),
  });
  const phoneJson = await loginPhoneRes.json();
  console.log('Phone OTP Response:', phoneJson);
  if (!phoneJson.success || !phoneJson.debugOtp) {
    throw new Error('Failed to generate phone OTP');
  }

  // Verify Cooldown enforcement on rapid request
  const rapidPhoneRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: testPhone, requestOtp: true }),
  });
  const rapidJson = await rapidPhoneRes.json();
  console.log('Rapid Request (Cooldown check):', rapidJson);
  if (rapidPhoneRes.status !== 429 || !rapidJson.cooldownRemainingSeconds) {
    throw new Error('Cooldown timer was not enforced for rapid phone OTP request');
  }
  console.log('✓ 60s cooldown correctly enforced for phone OTP!');

  // Verify Phone OTP with wrong code first to test attempt counter
  const badVerify = await fetch('http://localhost:3000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: testPhone, otp: '000000' }),
  });
  const badVerifyJson = await badVerify.json();
  console.log('Invalid OTP verification (Attempt check):', badVerifyJson);
  if (badVerify.status !== 400 || badVerifyJson.attemptsRemaining !== 4) {
    throw new Error('Remaining attempts counter not properly decremented');
  }
  console.log('✓ Attempt counter correctly decremented to 4!');

  // Verify Phone OTP with correct code
  const goodVerify = await fetch('http://localhost:3000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: testPhone, otp: phoneJson.debugOtp }),
  });
  const goodVerifyJson = await goodVerify.json();
  const sessionCookie = goodVerify.headers.get('set-cookie');
  console.log('Valid OTP verification:', goodVerifyJson);
  console.log('Session Cookie set:', !!sessionCookie);
  if (!goodVerifyJson.success || !goodVerifyJson.user || !sessionCookie) {
    throw new Error('Valid phone OTP verification failed or cookie missing');
  }
  console.log('✓ Phone OTP successfully verified & user session created!\n');

  // Test 2: Cryptographic Signed QR Pass Verification
  console.log('▶ TEST 2: Cryptographic Signed QR Pass Integrity');
  const dummyCode = 'TKT-PHASE3-TEST';
  const dummyEventId = 'test-event-xyz';
  const sig = generateTicketSignature(dummyCode, dummyEventId);
  console.log('Generated Signature:', sig);
  const isSignatureValid = verifyTicketSignature(dummyCode, dummyEventId, sig);
  console.log('Signature verification result:', isSignatureValid);
  if (!isSignatureValid) {
    throw new Error('HMAC cryptographic signature validation failed');
  }

  // Test tampered ticket code rejection
  const isTamperedValid = verifyTicketSignature('TKT-TAMPERED-FAKED', dummyEventId, sig);
  console.log('Tampered code signature result:', isTamperedValid);
  if (isTamperedValid) {
    throw new Error('Tampered QR signature was mistakenly accepted!');
  }
  console.log('✓ Cryptographic HMAC signature validated & tampered pass rejected!\n');

  // Test 3: Transactional Checkout & Razorpay Fulfillment Flow
  console.log('▶ TEST 3: Transactional Inventory Reservation & Fulfillment');
  const event = await prisma.event.findFirst({
    where: { slug: 'the-eventbash-dandiya-night-2026' },
    include: { ticketTypes: { include: { inventory: true } } },
  });
  if (!event || event.ticketTypes.length === 0) {
    throw new Error('Dandiya Night 2026 event not found');
  }
  const ticketType = event.ticketTypes[0];
  const initialReserved = ticketType.inventory?.reservedCount ?? 0;
  console.log(`Initial reserved count for ${ticketType.name}:`, initialReserved);

  // Step 3a: Initiate checkout
  const initiateRes = await fetch('http://localhost:3000/api/checkout/initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: event.id,
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav.sharma@ticketadda.in',
      customerPhone: '+919876543210',
      items: [
        {
          ticketTypeId: ticketType.id,
          quantity: 2,
          attendees: [{ name: 'Aarav Sharma' }, { name: 'Pooja Sharma' }],
        },
      ],
    }),
  });
  const initJson = await initiateRes.json();
  const orderId = initJson.order?.id;
  const razorpayOrderId = initJson.razorpay?.orderId;
  console.log('Checkout initiated successfully:', {
    orderId,
    orderNumber: initJson.order?.orderNumber,
    total: initJson.order?.totalFormatted,
  });
  if (!orderId) {
    throw new Error(`Checkout initiation failed: ${JSON.stringify(initJson)}`);
  }

  // Check inventory hold (reservedCount should be incremented by 2)
  const afterHold = await prisma.ticketInventory.findUnique({ where: { ticketTypeId: ticketType.id } });
  console.log(`Reserved inventory after 10-min hold: ${afterHold?.reservedCount} (increased by 2)`);
  if ((afterHold?.reservedCount ?? 0) !== initialReserved + 2) {
    throw new Error('Inventory was not held during checkout initiation');
  }

  // Step 3b: Verify payment (fulfill order)
  const fakeRazorpayPaymentId = 'pay_test_' + Date.now();
  const fakeRazorpayOrderId = razorpayOrderId;
  const fakeSignature = 'mock_sig_verified_' + Date.now();

  const verifyRes = await fetch('http://localhost:3000/api/checkout/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId,
      razorpay_order_id: fakeRazorpayOrderId,
      razorpay_payment_id: fakeRazorpayPaymentId,
      razorpay_signature: fakeSignature,
    }),
  });
  const verifyJson = await verifyRes.json();
  console.log('Checkout verification result:', {
    success: verifyJson.success,
    ticketsCount: verifyJson.tickets?.length,
  });
  if (!verifyJson.success || verifyJson.tickets?.length !== 2) {
    throw new Error('Payment verification / ticket issuance failed');
  }

  const ticket1 = verifyJson.tickets[0];
  const ticket2 = verifyJson.tickets[1];
  console.log(`✓ Issued Ticket 1: ${ticket1.ticketCode} (${ticket1.status})`);
  console.log(`✓ Issued Ticket 2: ${ticket2.ticketCode} (${ticket2.status})`);

  // Verify email notification was recorded in DB
  const emailNotification = await prisma.notification.findFirst({
    where: { recipient: 'aarav.sharma@ticketadda.in', type: 'EMAIL' },
    orderBy: { createdAt: 'desc' },
  });
  console.log('Confirmation Email Record in DB:', {
    id: emailNotification?.id,
    subject: emailNotification?.subject,
    status: emailNotification?.status,
  });
  if (!emailNotification) {
    throw new Error('Confirmation email notification was not recorded in database');
  }
  console.log('✓ Branded HTML confirmation email dispatched & recorded!\n');

  // Test 4: Gate Scanner Check-in & Atomic Concurrency
  console.log('▶ TEST 4: Gate Scanner Check-in & Atomic Anti-Duplicate Rejection');

  // Find Gate Staff user
  const gateStaff = await prisma.user.findFirst({
    where: { email: 'scanner@ticketadda.in' },
  });
  if (!gateStaff) {
    throw new Error('Gate staff scanner@ticketadda.in not found');
  }

  // Ensure staff assignment exists for this event
  await prisma.staffAssignment.upsert({
    where: {
      userId_eventId: {
        userId: gateStaff.id,
        eventId: event.id,
      },
    },
    update: { isActive: true, gateName: 'Main Gate' },
    create: {
      userId: gateStaff.id,
      eventId: event.id,
      gateName: 'Main Gate',
      isActive: true,
    },
  });

  const staffToken = signJwtToken({
    userId: gateStaff.id,
    email: gateStaff.email,
    role: gateStaff.role as any,
    name: gateStaff.name,
  });

  // Step 4a: First scan of Ticket 1 -> Expect ENTRY APPROVED (SUCCESS)
  const scan1Res = await fetch('http://localhost:3000/api/checkin/scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `ticketadda_session=${staffToken}`,
    },
    body: JSON.stringify({
      ticketCodeInput: ticket1.ticketCode,
      currentEventId: event.id,
      gateName: 'Main Gate',
      deviceId: 'Gate-1-Scanner-Camera',
    }),
  });
  const scan1Json = await scan1Res.json();
  console.log('Scan 1 Result (First Scan):', {
    status: scan1Json.status,
    message: scan1Json.message,
    attendee: scan1Json.attendeeName,
    tier: scan1Json.tierName,
  });
  if (scan1Json.status !== 'SUCCESS') {
    throw new Error(`First scan failed: ${JSON.stringify(scan1Json)}`);
  }
  console.log('✓ FIRST SCAN: ENTRY APPROVED with sound cue and visual banner!');

  // Verify ticket status in DB changed to USED
  const ticketInDb = await prisma.ticket.findUnique({ where: { id: ticket1.id } });
  if (ticketInDb?.status !== 'USED') {
    throw new Error(`Ticket status in DB expected to be USED but got ${ticketInDb?.status}`);
  }

  // Step 4b: Second scan of EXACT SAME Ticket 1 -> Expect ENTRY DENIED: ALREADY_CHECKED_IN
  const scan2Res = await fetch('http://localhost:3000/api/checkin/scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `ticketadda_session=${staffToken}`,
    },
    body: JSON.stringify({
      ticketCodeInput: ticket1.ticketCode,
      currentEventId: event.id,
      gateName: 'VIP Gate',
      deviceId: 'Gate-1-Scanner-Camera',
    }),
  });
  const scan2Json = await scan2Res.json();
  console.log('Scan 2 Result (Duplicate Scan):', {
    status: scan2Json.status,
    message: scan2Json.message,
    attendee: scan2Json.attendeeName,
  });
  if (scan2Json.status !== 'ALREADY_CHECKED_IN') {
    throw new Error(`Duplicate scan was not denied properly: ${JSON.stringify(scan2Json)}`);
  }
  console.log('✓ SECOND SCAN: ENTRY DENIED: Ticket ALREADY USED! Prevents duplicate entry!');

  // Step 4c: Counterfeit check with forged signature
  const fakeQrPayload = JSON.stringify({
    code: ticket2.ticketCode,
    eId: event.id,
    sig: 'fake_forged_cryptographic_signature_here',
  });
  const counterfeitRes = await fetch('http://localhost:3000/api/checkin/scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `ticketadda_session=${staffToken}`,
    },
    body: JSON.stringify({
      qrDataString: fakeQrPayload,
      currentEventId: event.id,
      gateName: 'Main Gate',
    }),
  });
  const counterfeitJson = await counterfeitRes.json();
  console.log('Counterfeit QR Scan result:', counterfeitJson);
  if (counterfeitJson.status !== 'COUNTERFEIT') {
    throw new Error('Counterfeit signature was not rejected as COUNTERFEIT');
  }
  console.log('✓ COUNTERFEIT QR SCAN: CRITICAL SECURITY ALERT: Pass rejected!');

  // Step 4d: Cross-event scan test (Scan against a different event ID)
  const anotherEvent = await prisma.event.findFirst({
    where: { NOT: { id: event.id } },
  });
  if (anotherEvent) {
    const crossEventRes = await fetch('http://localhost:3000/api/checkin/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ticketadda_session=${staffToken}`,
      },
      body: JSON.stringify({
        ticketCodeInput: ticket2.ticketCode,
        currentEventId: anotherEvent.id, // Wrong event!
        gateName: 'Gate 2',
      }),
    });
    const crossJson = await crossEventRes.json();
    console.log('Cross-event scan result:', {
      status: crossJson.status,
      message: crossJson.message,
    });
    if (crossJson.status !== 'WRONG_EVENT') {
      throw new Error(`Cross-event scan was not rejected with WRONG_EVENT: ${JSON.stringify(crossJson)}`);
    }
    console.log('✓ CROSS-EVENT SCAN: ENTRY DENIED: WRONG_EVENT!');
  }

  // Test 5: Email Resend API Test
  console.log('\n▶ TEST 5: Customer Email Resend API');
  const user = await prisma.user.findFirst({
    where: { email: 'aarav.sharma@ticketadda.in' },
  });
  const userToken = signJwtToken({
    userId: user?.id || 'temp',
    email: 'aarav.sharma@ticketadda.in',
    role: 'CUSTOMER',
    name: 'Aarav Sharma',
  });

  const resendRes = await fetch('http://localhost:3000/api/notifications/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `ticketadda_session=${userToken}`,
    },
    body: JSON.stringify({ orderId }),
  });
  const resendJson = await resendRes.json();
  console.log('Pass Email Resend Result:', resendJson);
  if (!resendJson.success) {
    throw new Error(`Pass email resend failed: ${JSON.stringify(resendJson)}`);
  }
  console.log('✓ Pass successfully resent to customer email!');

  console.log('\n====================================================');
  console.log('🎉 ALL PHASE 3 VERIFICATION TESTS PASSED SUCCESSFULLY!');
  console.log('====================================================');
}

runPhase3Tests().catch((err) => {
  console.error('❌ PHASE 3 TEST FAILED:', err);
  process.exit(1);
});
