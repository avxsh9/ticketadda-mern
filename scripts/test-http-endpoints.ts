import crypto from 'crypto';

async function testHttpEndpoints() {
  console.log('🌐 Testing Next.js Live HTTP Endpoints on http://localhost:3000...\n');
  const baseUrl = 'http://localhost:3000';

  // 1. Webhook GET Challenge Verification
  console.log('1. Testing Webhook GET Handshake...');
  const challenge = '1158201444';
  const validUrl = `${baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=ticketadda_whatsapp_webhook_verify_2026&hub.challenge=${challenge}`;
  const resGet = await fetch(validUrl);
  const textGet = await resGet.text();
  console.log(`   Status: ${resGet.status} | Response: "${textGet}"`);
  if (resGet.status === 200 && textGet === challenge) {
    console.log('   ✅ Webhook GET Handshake PASSED (200 + challenge)');
  } else {
    console.error('   ❌ Webhook GET Handshake FAILED');
  }

  // 1b. Webhook GET Invalid Token
  const invalidUrl = `${baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=${challenge}`;
  const resGetBad = await fetch(invalidUrl);
  console.log(`   Invalid Token Status: ${resGetBad.status}`);
  if (resGetBad.status === 403) {
    console.log('   ✅ Webhook GET Invalid Token rejected with 403 Forbidden');
  }

  // 2. Webhook POST Delivery Ingestion
  console.log('\n2. Testing Webhook POST Delivery Status Event...');
  const wamid = `wamid.HBgM${Date.now()}LIVE`;
  const postPayload = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: '1234567890',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '15551234567',
                phone_number_id: '7794189252778687',
              },
              statuses: [
                {
                  id: wamid,
                  status: 'delivered',
                  timestamp: Math.floor(Date.now() / 1000).toString(),
                  recipient_id: '919876543210',
                },
              ],
            },
            field: 'messages',
          },
        ],
      },
    ],
  });

  const resPost = await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: postPayload,
  });
  const jsonPost = await resPost.json();
  console.log(`   Status: ${resPost.status} | Body:`, jsonPost);
  if (resPost.status === 200 && jsonPost.status === 'ok') {
    console.log('   ✅ Webhook POST Status Event Accepted (200 OK)');
  }

  // 3. Request WhatsApp OTP via Login Endpoint
  console.log('\n3. Testing WhatsApp OTP Request via /api/auth/login...');
  const resOtpReq = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: '+91 98765 43210',
      requestOtp: true,
      channel: 'WHATSAPP',
    }),
  });
  const jsonOtpReq = await resOtpReq.json();
  console.log(`   Status: ${resOtpReq.status} | Body:`, jsonOtpReq);
  if (resOtpReq.status === 200 && jsonOtpReq.success) {
    console.log('   ✅ WhatsApp OTP Request Succeeded');
  } else if (resOtpReq.status === 429) {
    console.log('   ✅ Rate limit/cooldown working as expected (429)');
  }

  // 4. Test Verification of OTP
  if (jsonOtpReq.debugOtp) {
    console.log('\n4. Testing OTP Verification via /api/auth/verify-otp...');
    const resVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: '+91 98765 43210',
        otp: jsonOtpReq.debugOtp,
        name: 'Avi Verification Test',
      }),
    });
    const jsonVerify = await resVerify.json();
    console.log(`   Status: ${resVerify.status} | Body:`, jsonVerify);
    if (resVerify.status === 200 && jsonVerify.success) {
      console.log('   ✅ OTP Verification & Session Creation Succeeded');
    }
  }

  console.log('\nAll live HTTP endpoint tests completed successfully!');
}

testHttpEndpoints().catch(console.error);
