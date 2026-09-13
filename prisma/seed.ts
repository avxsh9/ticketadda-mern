import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Ticket Adda database seed...');

  // 1. Clean existing records for fresh idempotency
  await prisma.systemSetting.deleteMany();
  await prisma.siteContent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.ticketReservation.deleteMany();
  await prisma.order.deleteMany();
  await prisma.ticketInventory.deleteMany();
  await prisma.ticketType.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.event.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.organizer.deleteMany();
  await prisma.otpVerification.deleteMany();
  await prisma.user.deleteMany();

  // 2. System Settings Initialization
  await prisma.systemSetting.createMany({
    data: [
      {
        key: 'platform_name',
        value: 'Ticket Adda',
        category: 'GENERAL',
        description: 'Commercial brand name for public portal and email notifications',
      },
      {
        key: 'support_email',
        value: 'contact@ticketadda.in',
        category: 'GENERAL',
        description: 'Customer help desk and concierge email',
      },
      {
        key: 'support_phone',
        value: '+91 99887 76655',
        category: 'GENERAL',
        description: 'Support helpline displayed on digital passes and footers',
      },
      {
        key: 'convenience_fee_percent',
        value: '2.0',
        category: 'FEES',
        description: 'Platform booking convenience fee percentage on ticket subtotal',
      },
      {
        key: 'gst_rate_percent',
        value: '18.0',
        category: 'FEES',
        description: 'Standard GST applied strictly on booking convenience fee',
      },
      {
        key: 'razorpay_mode',
        value: 'TEST',
        category: 'PAYMENTS',
        description: 'Payment gateway environment mode (TEST | LIVE)',
      },
      {
        key: 'enable_email_otp',
        value: 'true',
        category: 'SECURITY',
        description: 'Primary email OTP authentication enabled for all attendees',
      },
      {
        key: 'enable_whatsapp_otp',
        value: 'false',
        category: 'SECURITY',
        description: 'Official WhatsApp Business API integration (ready when production credentials added)',
      },
      {
        key: 'refund_policy_note',
        value: 'Tickets are non-refundable unless the event is officially cancelled by organizers.',
        category: 'FEES',
        description: 'Terms displayed at checkout and on ticket passes',
      },
    ],
  });
  console.log('✅ Initialized 9 dynamic SystemSettings');

  // 3. Site Content Configuration
  await prisma.siteContent.createMany({
    data: [
      {
        section: 'ANNOUNCEMENT_BAR',
        title: 'Launch Announcement',
        content: JSON.stringify({
          text: '⚡ Early Bird Passes Active: The Eventbash Dandiya Night 2026 — Limited Capacity',
          link: '/events/the-eventbash-dandiya-night-2026',
          badge: 'FESTIVAL DROP',
          isActive: true,
        }),
        isActive: true,
      },
      {
        section: 'HERO_BANNER',
        title: 'Main Hero',
        content: JSON.stringify({
          eyebrow: 'OFFICIAL FESTIVAL & LIVE EVENT PARTNER: THE EVENTBASH',
          headline: 'Live Passes for India’s Premier Festival & Concert Nights',
          subheadline:
            'Direct organizer-verified tickets. Cryptographic HMAC QR check-in. Zero scalper markups. Engineered for high-energy experiences.',
          primaryCtaText: 'Explore Dandiya Night 2026',
          primaryCtaLink: '/events/the-eventbash-dandiya-night-2026',
          secondaryCtaText: 'Browse Events',
          secondaryCtaLink: '#events',
        }),
        isActive: true,
      },
      {
        section: 'HOMEPAGE_PROMO',
        title: 'The Eventbash Feature Spotlight',
        content: JSON.stringify({
          badge: 'FEATURED CURATOR',
          title: 'The Eventbash Experience',
          subtitle:
            'Curating signature grand Navratri spectacles, high-voltage celebrity Garba nights, and unforgettable cultural utsavs across India.',
          metric1: '50,000+ Festive Attendees',
          metric2: '100% Anti-Counterfeit Passes',
          metric3: 'Direct Organizer Settlement',
        }),
        isActive: true,
      },
    ],
  });
  console.log('✅ Initialized dynamic SiteContent records');

  // 4. Create Super Admin
  const adminPasswordHash = await bcrypt.hash('TicketAdda@2026', 10);
  const superAdmin = await prisma.user.create({
    data: {
      email: 'admin@ticketadda.in',
      phone: '+919876543210',
      name: 'Ticket Adda Admin',
      role: 'SUPER_ADMIN',
      passwordHash: adminPasswordHash,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });
  console.log(`✅ Super Admin created: ${superAdmin.email}`);

  // 5. Create Organizer User and Company ("The Eventbash")
  const organizerPasswordHash = await bcrypt.hash('Eventbash@2026', 10);
  const organizerUser = await prisma.user.create({
    data: {
      email: 'contact@theeventbash.com',
      phone: '+919988776655',
      name: 'The Eventbash Team',
      role: 'ORGANIZER',
      passwordHash: organizerPasswordHash,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });

  const eventbash = await prisma.organizer.create({
    data: {
      userId: organizerUser.id,
      companyName: 'The Eventbash',
      slug: 'the-eventbash',
      description:
        'Pioneering experiential event management, grand festive spectacles, and signature cultural nights across India.',
      contactEmail: 'contact@theeventbash.com',
      contactPhone: '+91 99887 76655',
      logoUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80',
      isVerified: true,
    },
  });
  console.log(`✅ Organizer created: ${eventbash.companyName}`);

  // 6. Create Venues
  const venueBangalore = await prisma.venue.create({
    data: {
      name: 'Grand Royal Palace Grounds',
      slug: 'grand-royal-palace-grounds',
      address: 'Gate 4, Bellary Road, Near Jayamahal',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560006',
      latitude: 13.0035,
      longitude: 77.5891,
      capacity: 5000,
      googleMapsUrl: 'https://maps.google.com/?q=Palace+Grounds+Bengaluru',
    },
  });

  const venueAhmedabad = await prisma.venue.create({
    data: {
      name: 'Karnavati Club Outdoor Arena',
      slug: 'karnavati-club-outdoor-arena',
      address: 'SG Highway, Mumatpura Patiya',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380058',
      latitude: 23.0135,
      longitude: 72.5025,
      capacity: 8000,
      googleMapsUrl: 'https://maps.google.com/?q=Karnavati+Club+Ahmedabad',
    },
  });

  const venueMumbai = await prisma.venue.create({
    data: {
      name: 'MMRDA Open Air Grounds',
      slug: 'mmrda-open-air-grounds',
      address: 'Bandra Kurla Complex (BKC), G Block',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400051',
      latitude: 19.0657,
      longitude: 72.8687,
      capacity: 10000,
      googleMapsUrl: 'https://maps.google.com/?q=MMRDA+Grounds+BKC+Mumbai',
    },
  });
  console.log(`✅ Venues created in Bengaluru, Ahmedabad, and Mumbai`);

  // 7. Flagship Event: Dandiya Night 2026 (Bengaluru)
  const dandiyaEvent = await prisma.event.create({
    data: {
      organizerId: eventbash.id,
      venueId: venueBangalore.id,
      title: 'The Eventbash Dandiya Night 2026 — Grand Navratri Utsav',
      slug: 'the-eventbash-dandiya-night-2026',
      city: 'Bengaluru',
      tagline: 'Experience Bangalore’s biggest, most electrifying festive Dandiya & Garba celebration',
      description: `Get ready to swirl, dance, and celebrate the vibrancy of Navratri at The Eventbash Dandiya Night 2026! 
Immerse yourself in high-energy live Dhol beats, celebrity Gujarati folk singers, fusion DJ sets, traditional food counters, photo booths, and a dazzling open-air festival arena under the stars.

Highlights:
• 50+ Dhol Tasha artists & renowned folk troupe flown in directly from Gujarat
• Massive 40,000 sq.ft. wooden dance floor setup to protect your feet
• Gourmet street food & authentic festive beverage stalls
• Complimentary designer Dandiya sticks with Couple and VIP passes
• Best Dressed & Best Garba Dancer prizes worth ₹1,00,000+
• State-of-the-art concert lighting, visual effects & high-definition acoustics`,
      category: 'FESTIVAL',
      tags: JSON.stringify(['Navratri', 'Dandiya', 'Garba', 'Live Music', 'Food Festival', 'The Eventbash', 'Family Friendly']),
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=85',
      galleryUrls: JSON.stringify([
        'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80',
        'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80',
        'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80',
        'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
      ]),
      startDate: new Date('2026-10-18T18:30:00+05:30'),
      endDate: new Date('2026-10-18T23:30:00+05:30'),
      gatesOpenTime: '06:00 PM',
      ageRestriction: 'Open to All (Children below 5 free entry)',
      dressCode: 'Traditional Festive Attire (Chaniya Choli / Kediyu / Kurta)',
      status: 'PUBLISHED',
      isFeatured: true,
      seoTitle: 'The Eventbash Dandiya Night 2026 | Official Passes on Ticket Adda',
      seoDescription: 'Book official passes for The Eventbash Dandiya Night 2026 at Palace Grounds Bengaluru. Live dhol beats, celebrity folk artists, and VIP lounges.',
      termsConditions: `1. Entry strictly permitted with valid Ticket Adda digital QR ticket.
2. Gates open at 06:00 PM; performances start at 07:00 PM sharp.
3. Outside food, alcoholic beverages, and hazardous materials are strictly prohibited.
4. Organizers reserve the right of admission. Security frisking mandatory at entrance.
5. Tickets once booked are non-refundable unless the event is officially cancelled.`,
    },
  });

  // Ticket Tiers for Flagship Event
  const ticketTiers = [
    {
      name: 'Early Bird — Female Entry',
      category: 'GENERAL',
      description: 'Single female attendee pass. Includes venue access and festive photo booth access.',
      priceInPaise: 39900,
      originalPriceInPaise: 59900,
      totalCapacity: 500,
      maxPerOrder: 6,
      sortOrder: 1,
    },
    {
      name: 'Early Bird — Male Entry',
      category: 'GENERAL',
      description: 'Single male attendee pass. Includes general floor access and live artist concert viewing.',
      priceInPaise: 49900,
      originalPriceInPaise: 69900,
      totalCapacity: 500,
      maxPerOrder: 6,
      sortOrder: 2,
    },
    {
      name: 'Couple Pass (1 Male + 1 Female)',
      category: 'COUPLE',
      description: 'Entry pass for one couple. Includes 2 complimentary pairs of premium Dandiya sticks.',
      priceInPaise: 79900,
      originalPriceInPaise: 119900,
      totalCapacity: 800,
      maxPerOrder: 4,
      sortOrder: 3,
    },
    {
      name: 'Family Feast Pass (4 Persons)',
      category: 'FAMILY',
      description: 'Entry for 4 family members. Includes 4 pairs of Dandiya sticks & ₹400 Food Coupon voucher.',
      priceInPaise: 149900,
      originalPriceInPaise: 219900,
      totalCapacity: 200,
      maxPerOrder: 2,
      sortOrder: 4,
    },
    {
      name: 'VIP Royal Lounge (Table of 6)',
      category: 'VIP',
      description: 'Reserved elevated lounge seating, dedicated waiter service, complimentary snacks & drinks platter, fast-track VIP queue.',
      priceInPaise: 499900,
      originalPriceInPaise: 699900,
      totalCapacity: 50,
      maxPerOrder: 2,
      sortOrder: 5,
    },
  ];

  for (const tier of ticketTiers) {
    const createdTier = await prisma.ticketType.create({
      data: { eventId: dandiyaEvent.id, ...tier },
    });

    await prisma.ticketInventory.create({
      data: {
        ticketTypeId: createdTier.id,
        totalCapacity: tier.totalCapacity,
        reservedCount: 0,
        soldCount: 0,
        version: 0,
      },
    });
  }
  console.log(`✅ Created ${ticketTiers.length} ticket tiers for Dandiya Night.`);

  // 8. Event 2: Ahmedabad Mega Garba Utsav (Ahmedabad)
  const garbaEvent = await prisma.event.create({
    data: {
      organizerId: eventbash.id,
      venueId: venueAhmedabad.id,
      title: 'Ahmedabad Mega Garba Mahotsav 2026',
      slug: 'ahmedabad-mega-garba-mahotsav-2026',
      city: 'Ahmedabad',
      tagline: 'The mother of all Garba nights in the heart of Gujarat with top folk legends',
      description: `Experience the raw authenticity and spiritual majesty of Gujarat’s premier Navratri celebration. Featuring legendary orchestra troupes, traditional Rass Garba competitions, and over 15,000 dancers in full traditional attire.`,
      category: 'FESTIVAL',
      tags: JSON.stringify(['Garba', 'Folk', 'Ahmedabad', 'Traditional', 'Mega Utsav']),
      bannerUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=85',
      startDate: new Date('2026-10-20T19:00:00+05:30'),
      endDate: new Date('2026-10-21T01:00:00+05:30'),
      gatesOpenTime: '06:30 PM',
      ageRestriction: 'Open to All',
      dressCode: 'Strictly Traditional Kutchi / Gujarati Chaniya Choli',
      status: 'PUBLISHED',
      isFeatured: false,
    },
  });

  const ahmedabadTiers = [
    { name: 'General Arena Entry', category: 'GENERAL', priceInPaise: 29900, totalCapacity: 2000, maxPerOrder: 6 },
    { name: 'Couple Season Pass', category: 'COUPLE', priceInPaise: 69900, totalCapacity: 800, maxPerOrder: 4 },
  ];
  for (const t of ahmedabadTiers) {
    const created = await prisma.ticketType.create({ data: { eventId: garbaEvent.id, ...t } });
    await prisma.ticketInventory.create({ data: { ticketTypeId: created.id, totalCapacity: t.totalCapacity, version: 0 } });
  }

  // 9. Event 3: Mumbai Bollywood Fusion Fest 2026
  const bollywoodEvent = await prisma.event.create({
    data: {
      organizerId: eventbash.id,
      venueId: venueMumbai.id,
      title: 'Mumbai Bollywood Fusion Night & Dhol Utsav 2026',
      slug: 'mumbai-bollywood-fusion-dhol-utsav-2026',
      city: 'Mumbai',
      tagline: 'Where high-energy Bollywood club hits collide with explosive live Punjabi & Gujarati Dhol',
      description: `Mumbai’s premier open-air party at BKC! Celebrity DJs, neon Dandiya zones, cocktail bars, gourmet food trucks, and celebrity star guest appearances.`,
      category: 'FESTIVAL',
      tags: JSON.stringify(['Bollywood', 'Fusion', 'Mumbai', 'BKC', 'DJ Night']),
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=85',
      startDate: new Date('2026-10-24T19:30:00+05:30'),
      endDate: new Date('2026-10-25T01:30:00+05:30'),
      gatesOpenTime: '06:00 PM',
      ageRestriction: '18+ Only',
      dressCode: 'Smart Casual / Indo-Western Festive',
      status: 'PUBLISHED',
      isFeatured: false,
    },
  });

  const mumbaiTiers = [
    { name: 'Early Bird Single Pass', category: 'GENERAL', priceInPaise: 49900, totalCapacity: 1500, maxPerOrder: 6 },
    { name: 'VIP Access + 2 Free Drinks', category: 'VIP', priceInPaise: 129900, totalCapacity: 300, maxPerOrder: 4 },
  ];
  for (const t of mumbaiTiers) {
    const created = await prisma.ticketType.create({ data: { eventId: bollywoodEvent.id, ...t } });
    await prisma.ticketInventory.create({ data: { ticketTypeId: created.id, totalCapacity: t.totalCapacity, version: 0 } });
  }
  console.log('✅ Created multi-city events for Ahmedabad and Mumbai');

  // 10. Promotional Coupons
  await prisma.coupon.createMany({
    data: [
      {
        code: 'DANDIYA100',
        discountType: 'FLAT',
        discountValue: 10000, // ₹100
        minOrderInPaise: 79900,
        maxUses: 1000,
        isActive: true,
        eventId: dandiyaEvent.id,
      },
      {
        code: 'FESTIVE10',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minOrderInPaise: 50000,
        maxDiscountInPaise: 50000,
        maxUses: 500,
        isActive: true,
      },
      {
        code: 'VIP500',
        discountType: 'FLAT',
        discountValue: 50000, // ₹500
        minOrderInPaise: 300000,
        maxUses: 100,
        isActive: true,
      },
    ],
  });
  console.log('✅ Created promotional coupons: DANDIYA100, FESTIVE10, VIP500');

  // 11. Create Standard Role Test Accounts
  const gateStaffPasswordHash = await bcrypt.hash('GateStaff@2026', 10);
  const gateStaff = await prisma.user.create({
    data: {
      email: 'scanner@ticketadda.in',
      phone: '+919811122334',
      name: 'Main Gate Scanner Staff',
      role: 'GATE_STAFF',
      passwordHash: gateStaffPasswordHash,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });
  console.log(`✅ Gate Staff created: ${gateStaff.email}`);

  const customerPasswordHash = await bcrypt.hash('Customer@2026', 10);
  const customerUser = await prisma.user.create({
    data: {
      email: 'avi@ticketadda.in',
      phone: '+919876500001',
      name: 'Avi Verma',
      role: 'CUSTOMER',
      passwordHash: customerPasswordHash,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });
  console.log(`✅ Primary Customer created: ${customerUser.email}`);

  const sampleCustomer = await prisma.user.create({
    data: {
      email: 'rohan.sharma@example.com',
      phone: '+919123456780',
      name: 'Rohan Sharma',
      role: 'CUSTOMER',
      passwordHash: customerPasswordHash,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
  });
  console.log(`✅ Sample Customer created: ${sampleCustomer.email}`);

  console.log('🎉 Comprehensive database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
