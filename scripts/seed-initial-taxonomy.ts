import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding baseline taxonomy...');

  const categories = [
    { name: 'Festivals', slug: 'FESTIVAL', description: 'Cultural, Dandiya, Holi, and seasonal festivals', icon: 'Sparkles', sortOrder: 1 },
    { name: 'Concerts', slug: 'CONCERT', description: 'Live stadium and arena music concerts', icon: 'Music', sortOrder: 2 },
    { name: 'College', slug: 'COLLEGE', description: 'Campus fests, inter-university tournaments', icon: 'GraduationCap', sortOrder: 3 },
    { name: 'Sports', slug: 'SPORTS', description: 'Cricket, Football, Marathon, and Badminton passes', icon: 'Trophy', sortOrder: 4 },
    { name: 'Comedy', slug: 'COMEDY', description: 'Stand-up specials and open mic nights', icon: 'Smile', sortOrder: 5 },
    { name: 'Experiences', slug: 'EXPERIENCE', description: 'Nightlife, dining, workshops, and pop-ups', icon: 'Compass', sortOrder: 6 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  const cities = [
    { name: 'Bengaluru', slug: 'bengaluru', state: 'Karnataka', isPopular: true },
    { name: 'Mumbai', slug: 'mumbai', state: 'Maharashtra', isPopular: true },
    { name: 'Delhi NCR', slug: 'delhi-ncr', state: 'Delhi', isPopular: true },
    { name: 'Hyderabad', slug: 'hyderabad', state: 'Telangana', isPopular: true },
    { name: 'Ahmedabad', slug: 'ahmedabad', state: 'Gujarat', isPopular: true },
    { name: 'Pune', slug: 'pune', state: 'Maharashtra', isPopular: false },
    { name: 'Chennai', slug: 'chennai', state: 'Tamil Nadu', isPopular: false },
    { name: 'Kolkata', slug: 'kolkata', state: 'West Bengal', isPopular: false },
    { name: 'Jaipur', slug: 'jaipur', state: 'Rajasthan', isPopular: false },
    { name: 'Goa', slug: 'goa', state: 'Goa', isPopular: false },
  ];

  for (const c of cities) {
    await prisma.city.upsert({
      where: { slug: c.slug },
      update: { name: c.name, state: c.state, isPopular: c.isPopular },
      create: c,
    });
  }

  console.log('✅ Baseline categories and cities seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
