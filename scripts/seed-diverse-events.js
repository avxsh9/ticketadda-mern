const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedCatalogEvents() {
  console.log('🌟 Seeding diverse production events into Ticket Adda catalog...');

  const organizer = await prisma.organizer.findFirst();
  if (!organizer) {
    throw new Error('No organizer found in DB. Run seed first.');
  }

  // 1. Ensure Venues
  const venuesData = [
    {
      name: 'Manpho Convention Centre',
      slug: 'manpho-convention-centre',
      address: 'No. 91/4, Veerannapalya, Nagavara Ring Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560045',
      capacity: 7500,
      googleMapsUrl: 'https://maps.google.com/?q=Manpho+Convention+Centre+Bengaluru',
    },
    {
      name: 'Siri Fort Auditorium',
      slug: 'siri-fort-auditorium',
      address: 'August Kranti Marg, Siri Fort Institutional Area',
      city: 'Delhi NCR',
      state: 'Delhi',
      postalCode: '110049',
      capacity: 2500,
      googleMapsUrl: 'https://maps.google.com/?q=Siri+Fort+Auditorium+Delhi',
    },
    {
      name: 'The Arena by TransStadia',
      slug: 'the-arena-by-transstadia',
      address: 'Near Kankaria Lake, Gate No. 3',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380022',
      capacity: 20000,
      googleMapsUrl: 'https://maps.google.com/?q=The+Arena+by+TransStadia+Ahmedabad',
    },
    {
      name: 'Famous Studios Mahalaxmi',
      slug: 'famous-studios-mahalaxmi',
      address: 'Dr E Moses Rd, Gandhi Nagar, Upper Worli',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400011',
      capacity: 3000,
      googleMapsUrl: 'https://maps.google.com/?q=Famous+Studios+Mumbai',
    },
  ];

  const venueMap = {};
  for (const vd of venuesData) {
    let v = await prisma.venue.findUnique({ where: { slug: vd.slug } });
    if (!v) {
      v = await prisma.venue.create({ data: vd });
      console.log(`✅ Created venue: ${v.name}`);
    }
    venueMap[vd.slug] = v;
  }

  // Get existing Mumbai venue as well
  const mmrda = await prisma.venue.findFirst({ where: { city: 'Mumbai' } });
  if (mmrda) venueMap['mmrda-open-air-grounds'] = mmrda;

  // 2. Events Definition
  const eventsToSeed = [
    {
      title: 'Sunburn Arena Bengaluru 2026 — World DJ Tour',
      slug: 'sunburn-arena-bengaluru-2026',
      tagline: 'The ultimate electronic dance music spectacle arrives in Bangalore',
      description: 'Prepare for an unforgettable night of high-octane electronic beats, monumental stage production, lasers, and world-class headliners at Sunburn Arena Bengaluru 2026.',
      category: 'CONCERT',
      city: 'Bengaluru',
      venueId: venueMap['manpho-convention-centre'].id,
      bannerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=85',
      tags: JSON.stringify(['Sunburn', 'EDM', 'Concert', 'Bengaluru', 'Music Festival']),
      startDate: new Date('2026-11-14T17:00:00+05:30'),
      endDate: new Date('2026-11-14T23:30:00+05:30'),
      gatesOpenTime: '04:30 PM',
      ageRestriction: '18+ Only (Government ID Required)',
      dressCode: 'Concert Casual / Rave Attire',
      status: 'PUBLISHED',
      isFeatured: true,
      tiers: [
        { name: 'Phase 1 General Admission', category: 'GENERAL', priceInPaise: 149900, originalPriceInPaise: 199900, capacity: 500 },
        { name: 'VIP Elevated Deck', category: 'VIP', priceInPaise: 299900, originalPriceInPaise: 399900, capacity: 200 },
        { name: 'Fan Pit Frontstage Access', category: 'VIP', priceInPaise: 499900, originalPriceInPaise: 599900, capacity: 100 },
      ],
    },
    {
      title: 'Zakir Khan Live — "Tathastu & Beyond" Tour',
      slug: 'zakir-khan-live-delhi-2026',
      tagline: 'Sakht Launda is back with 90 minutes of brand-new heartfelt storytelling',
      description: 'Experience India’s favorite storyteller Zakir Khan live in Delhi NCR. An evening packed with laughter, nostalgic anecdotes, poetic charm, and signature relatable comedy.',
      category: 'COMEDY',
      city: 'Delhi NCR',
      venueId: venueMap['siri-fort-auditorium'].id,
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800&q=85',
      tags: JSON.stringify(['Zakir Khan', 'Standup', 'Comedy', 'Delhi NCR', 'Live Show']),
      startDate: new Date('2026-10-24T19:00:00+05:30'),
      endDate: new Date('2026-10-24T21:30:00+05:30'),
      gatesOpenTime: '06:15 PM',
      ageRestriction: '16+ Recommended',
      dressCode: 'Smart Casuals',
      status: 'PUBLISHED',
      isFeatured: true,
      tiers: [
        { name: 'Balcony Tier Pass', category: 'GENERAL', priceInPaise: 79900, originalPriceInPaise: 99900, capacity: 300 },
        { name: 'Prime Stalls Center', category: 'GENERAL', priceInPaise: 129900, originalPriceInPaise: 149900, capacity: 250 },
        { name: 'VIP Front 5 Rows', category: 'VIP', priceInPaise: 199900, originalPriceInPaise: 249900, capacity: 100 },
      ],
    },
    {
      title: 'Mood Indigo 2026 — Asia’s Largest College Cultural Fest',
      slug: 'mood-indigo-mumbai-2026',
      tagline: 'Experience legendary music pro-nites, street arts, and campus energy',
      description: 'The annual flagship cultural phenomenon of IIT Bombay returns with international bands, Bollywood star nights, theatrical performances, competitive dance-offs, and vibrant carnival zones.',
      category: 'COLLEGE',
      city: 'Mumbai',
      venueId: mmrda ? mmrda.id : venueMap['famous-studios-mahalaxmi'].id,
      bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&q=85',
      tags: JSON.stringify(['Mood Indigo', 'IIT Bombay', 'College Fest', 'Pronite', 'Mumbai']),
      startDate: new Date('2026-12-18T16:00:00+05:30'),
      endDate: new Date('2026-12-21T23:00:00+05:30'),
      gatesOpenTime: '03:30 PM',
      ageRestriction: 'Open to All Students & Public',
      dressCode: 'College Casuals',
      status: 'PUBLISHED',
      isFeatured: true,
      tiers: [
        { name: 'Daily Student Festival Pass', category: 'GENERAL', priceInPaise: 39900, originalPriceInPaise: 49900, capacity: 1000 },
        { name: 'All 4-Days All Access Season Pass', category: 'VIP', priceInPaise: 89900, originalPriceInPaise: 119900, capacity: 500 },
      ],
    },
    {
      title: 'Pro Kabaddi Arena Super Clash 2026',
      slug: 'pro-kabaddi-super-clash-ahmedabad-2026',
      tagline: 'High-intensity kabaddi championship showdown under arena spotlights',
      description: 'Witness the country’s top raid masters and defenders battle it out in a thrilling double-header match at Ahmedabad’s state-of-the-art indoor sports arena.',
      category: 'SPORTS',
      city: 'Ahmedabad',
      venueId: venueMap['the-arena-by-transstadia'].id,
      bannerUrl: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&q=85',
      tags: JSON.stringify(['Kabaddi', 'Sports', 'Ahmedabad', 'Championship', 'Live Match']),
      startDate: new Date('2026-11-08T18:00:00+05:30'),
      endDate: new Date('2026-11-08T22:30:00+05:30'),
      gatesOpenTime: '05:00 PM',
      ageRestriction: 'Open to All',
      dressCode: 'Team Jersey / Casuals',
      status: 'PUBLISHED',
      isFeatured: false,
      tiers: [
        { name: 'East Stand General Entry', category: 'GENERAL', priceInPaise: 49900, originalPriceInPaise: 69900, capacity: 600 },
        { name: 'West Club Pavilion View', category: 'GENERAL', priceInPaise: 119900, originalPriceInPaise: 149900, capacity: 300 },
        { name: 'Courtside VIP Lounge with Buffet', category: 'VIP', priceInPaise: 249900, originalPriceInPaise: 299900, capacity: 120 },
      ],
    },
    {
      title: 'Boiler Room Mumbai — Underground Sound Showcase',
      slug: 'boiler-room-mumbai-2026',
      tagline: 'Raw intimate electronic music session featuring boundary-pushing selectors',
      description: 'The world-renowned underground music broadcast series returns to Mumbai with an intimate, 360-degree booth experience and relentless cutting-edge electronic rhythms.',
      category: 'EXPERIENCES',
      city: 'Mumbai',
      venueId: venueMap['famous-studios-mahalaxmi'].id,
      bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=85',
      tags: JSON.stringify(['Boiler Room', 'Electronic', 'Mumbai', 'Nightlife', 'Underground']),
      startDate: new Date('2026-11-28T20:00:00+05:30'),
      endDate: new Date('2026-11-29T03:00:00+05:30'),
      gatesOpenTime: '07:30 PM',
      ageRestriction: '21+ Only (Strict ID Check)',
      dressCode: 'All Black / Underground Chic',
      status: 'PUBLISHED',
      isFeatured: false,
      tiers: [
        { name: 'Early Bird Pass (Entry before 8:30 PM)', category: 'GENERAL', priceInPaise: 129900, originalPriceInPaise: 159900, capacity: 200 },
        { name: 'General Admission Any Time Pass', category: 'GENERAL', priceInPaise: 189900, originalPriceInPaise: 229900, capacity: 350 },
      ],
    },
  ];

  for (const evData of eventsToSeed) {
    const { tiers, ...eventFields } = evData;
    let existingEv = await prisma.event.findUnique({ where: { slug: eventFields.slug } });
    if (!existingEv) {
      existingEv = await prisma.event.create({
        data: {
          ...eventFields,
          organizerId: organizer.id,
          seoTitle: `${eventFields.title} | Passes on Ticket Adda`,
          seoDescription: eventFields.tagline,
          termsConditions: 'Entry strictly valid with Ticket Adda digital QR pass and matching Government Photo ID.',
        },
      });
      console.log(`✅ Created event: ${existingEv.title}`);

      // Create tiers
      for (const t of tiers) {
        const ticketTier = await prisma.ticketType.create({
          data: {
            eventId: existingEv.id,
            name: t.name,
            category: t.category,
            description: `Official pass for ${existingEv.title}.`,
            priceInPaise: t.priceInPaise,
            originalPriceInPaise: t.originalPriceInPaise,
            totalCapacity: t.capacity,
            maxPerOrder: 6,
            status: 'ACTIVE',
            isHidden: false,
            isComplimentary: false,
          },
        });

        await prisma.ticketInventory.create({
          data: {
            ticketTypeId: ticketTier.id,
            totalCapacity: t.capacity,
            soldCount: 0,
            reservedCount: 0,
            version: 0,
          },
        });
      }
    } else {
      console.log(`ℹ️ Event already exists: ${existingEv.title}`);
    }
  }

  const allEvents = await prisma.event.findMany({ select: { id: true, title: true, city: true, category: true } });
  console.log(`\n🎉 Done! Total events in catalog now: ${allEvents.length}`);
  console.log(allEvents);
}

seedCatalogEvents().catch(console.error).finally(() => prisma.$disconnect());
