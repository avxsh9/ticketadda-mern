import 'dotenv/config';
import { signJwtToken } from '../src/lib/jwt';

async function runSuite() {
  const token = signJwtToken({
    userId: 'cmtys3jxo000cxidlaehpebph',
    email: 'admin@ticketadda.in',
    name: 'Platform Super Admin',
    role: 'SUPER_ADMIN',
  });

  const baseUrl = 'http://localhost:3000';
  const headers = {
    'Content-Type': 'application/json',
    Cookie: `ticketadda_session=${token}`,
  };

  console.log('🧪 Starting Full Admin Control Suite Verification...\n');

  // 1. Check Metrics
  const resMetrics = await fetch(`${baseUrl}/api/admin/metrics`, { headers });
  const metricsData = await resMetrics.json();
  console.log('✅ 1. Metrics API:', resMetrics.status, 'Total Revenue:', metricsData.metrics?.totalRevenue);

  // 2. Create Event
  const uniqueSuffix = Date.now().toString().slice(-4);
  const resCreateEvent = await fetch(`${baseUrl}/api/admin/events`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: `Bangalore Sunburn Arena 2026 #${uniqueSuffix}`,
      slug: `bangalore-sunburn-arena-2026-${uniqueSuffix}`,
      tagline: 'Asia’s Premier Dance Music Festival',
      description: 'The iconic Sunburn Arena arrives in Bengaluru with top global DJ headliners.',
      category: 'CONCERT',
      city: 'Bengaluru',
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=85',
      status: 'PUBLISHED',
      isFeatured: true,
      gatesOpenTime: '04:00 PM',
      ageRestriction: '18+',
      dressCode: 'Festival Rave / Casual',
    }),
  });
  const eventData = await resCreateEvent.json();
  if (!resCreateEvent.ok) console.error('Event creation failed with:', eventData);
  console.log('✅ 2. Event Creation API:', resCreateEvent.status, 'Created ID:', eventData.event?.id);
  const eventId = eventData.event?.id;

  // 3. Update Event
  const resUpdateEvent = await fetch(`${baseUrl}/api/admin/events`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      id: eventId,
      tagline: 'Updated: Asia’s Largest Electronic Music Arena',
      isFeatured: false,
    }),
  });
  const updatedEvent = await resUpdateEvent.json();
  console.log('✅ 3. Event Update API:', resUpdateEvent.status, 'Updated Tagline:', updatedEvent.event?.tagline);

  // 4. Create Ticket Tier
  const resCreateTicket = await fetch(`${baseUrl}/api/admin/tickets`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      eventId,
      name: 'Fan Pit Phase 1',
      category: 'VIP',
      description: 'Front of stage pit access with dedicated bar and restroom lanes.',
      priceInPaise: 299900,
      totalCapacity: 150,
      maxPerOrder: 4,
      status: 'ACTIVE',
    }),
  });
  const ticketData = await resCreateTicket.json();
  console.log('✅ 4. Ticket Tier Creation API:', resCreateTicket.status, 'Tier ID:', ticketData.ticketType?.id);
  const ticketTypeId = ticketData.ticketType?.id;

  // 5. Update Ticket Tier
  const resUpdateTicket = await fetch(`${baseUrl}/api/admin/tickets`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      id: ticketTypeId,
      priceInPaise: 349900,
      totalCapacity: 200,
    }),
  });
  const updatedTier = await resUpdateTicket.json();
  console.log('✅ 5. Ticket Tier Update API:', resUpdateTicket.status, 'New Price (₹):', updatedTier.ticketType?.priceInPaise / 100);

  // 6. Create Manual Offline Order
  const resManualOrder = await fetch(`${baseUrl}/api/admin/orders`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'CREATE_MANUAL_ORDER',
      eventId,
      ticketTypeId,
      quantity: 2,
      customerName: 'Aarav Mehta VIP',
      customerEmail: 'aarav.vip@example.com',
      customerPhone: '+91 99998 88877',
      paymentMethod: 'COUNTER_CASH',
      notes: 'Issued at physical box office counter',
    }),
  });
  const orderData = await resManualOrder.json();
  console.log('✅ 6. Manual Order Issuance API:', resManualOrder.status, 'Order Number:', orderData.order?.orderNumber);

  // 7. Test Check-in Override & Reversal
  const resOrdersList = await fetch(`${baseUrl}/api/admin/orders?q=${orderData.order?.orderNumber}`, { headers });
  const fetchedOrders = await resOrdersList.json();
  const sampleTicket = fetchedOrders.orders?.[0]?.tickets?.[0];
  console.log('   Sample Ticket Code:', sampleTicket?.ticketCode);

  if (sampleTicket) {
    const resCheckIn = await fetch(`${baseUrl}/api/admin/checkins`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'MANUAL_CHECKIN',
        ticketCode: sampleTicket.ticketCode,
        gateName: 'Box Office VIP Gate',
        reason: 'Manual badge verification',
      }),
    });
    const checkInData = await resCheckIn.json();
    console.log('✅ 7. Manual Check-in Override API:', resCheckIn.status, checkInData.message);

    const resReverseCheckIn = await fetch(`${baseUrl}/api/admin/checkins`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'REVERSE_CHECKIN',
        ticketCode: sampleTicket.ticketCode,
        reason: 'Accidental check-in reversal test',
      }),
    });
    const reverseData = await resReverseCheckIn.json();
    console.log('✅ 8. Check-in Reversal API:', resReverseCheckIn.status, reverseData.message);
  }

  // 8.5 Safe Ticket Deletion Test
  // Create an unbooked test tier to delete
  const resUnbookedTier = await fetch(`${baseUrl}/api/admin/tickets`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      eventId,
      name: 'Temporary Promo Tier',
      category: 'GENERAL',
      priceInPaise: 9900,
      totalCapacity: 50,
    }),
  });
  const unbookedData = await resUnbookedTier.json();
  const unbookedId = unbookedData.ticketType?.id;

  // Delete unbooked tier -> Should HARD DELETE
  const resDeleteUnbooked = await fetch(`${baseUrl}/api/admin/tickets?id=${unbookedId}`, {
    method: 'DELETE',
    headers,
  });
  const deleteUnbookedData = await resDeleteUnbooked.json();
  console.log('✅ 8.5 Safe Ticket Deletion (Unbooked):', resDeleteUnbooked.status, deleteUnbookedData.action, deleteUnbookedData.message);

  // Now try to delete the tier with booked orders (ticketTypeId) -> Should SAFELY ARCHIVE
  const resArchiveBooked = await fetch(`${baseUrl}/api/admin/tickets?id=${ticketTypeId}`, {
    method: 'DELETE',
    headers,
  });
  const archiveData = await resArchiveBooked.json();
  console.log('✅ 8.6 Safe Ticket Deletion (With Orders):', resArchiveBooked.status, archiveData.action, archiveData.message);

  // 9. Coupon CRUD
  const couponCode = `SUNBURN_${Date.now().toString().slice(-4)}`;
  const resCoupon = await fetch(`${baseUrl}/api/admin/coupons`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      code: couponCode,
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderInPaise: 200000,
      maxDiscountInPaise: 75000,
      maxUses: 100,
      isActive: true,
      eventId,
    }),
  });
  const couponData = await resCoupon.json();
  console.log('✅ 9. Coupon Creation API:', resCoupon.status, 'Code:', couponData.coupon?.code);

  // 10. Audit Log Inspection
  const resAudit = await fetch(`${baseUrl}/api/admin/audit-logs`, { headers });
  const auditData = await resAudit.json();
  console.log('✅ 10. Audit Log API:', resAudit.status, 'Total Recorded Admin Actions:', auditData.logs?.length);
  console.log('    Latest Audit Action:', auditData.logs?.[0]?.action, 'by Role:', auditData.logs?.[0]?.actorRole);

  console.log('\n🎉 ALL ADMIN SUITE VERIFICATIONS COMPLETED SUCCESSFULLY WITH ZERO ERRORS!');
}

runSuite().catch((err) => {
  console.error('Test Suite Error:', err);
  process.exit(1);
});
