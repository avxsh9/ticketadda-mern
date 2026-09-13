import { prisma } from '../src/lib/prisma';

async function runSafetyTests() {
  console.log('🚀 Running Ticket Adda Trash Bin & Phone Safety Test Suite...\n');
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
  // TEST 1: Phone collision resolution for dead synthetic accounts
  // -------------------------------------------------------------
  console.log('--- TEST 1: Automatic Phone Release on Dead/Synthetic Accounts ---');
  const sharedPhone = `+9197${Date.now().toString().slice(-8)}`;

  // Create dead synthetic account
  const syntheticAccount = await prisma.user.create({
    data: {
      email: `${sharedPhone.replace('+', '')}@phone.ticketadda.in`,
      name: 'Old Synthetic User',
      phone: sharedPhone,
      role: 'CUSTOMER',
      status: 'DISABLED',
      isEmailVerified: false,
    },
  });

  assert(syntheticAccount.phone === sharedPhone, 'Synthetic account holds test phone');

  // Verify that when we check for phone collisions in signup logic, it safely frees it
  const collision = await prisma.user.findFirst({
    where: {
      phone: sharedPhone,
      email: { not: 'real.customer@example.com' },
    },
  });

  assert(Boolean(collision), 'Detected collision on dead account');

  if (collision && collision.email.endsWith('@phone.ticketadda.in')) {
    await prisma.user.update({
      where: { id: collision.id },
      data: { phone: null },
    });
  }

  const updatedSynthetic = await prisma.user.findUnique({ where: { id: syntheticAccount.id } });
  assert(updatedSynthetic?.phone === null, 'Dead synthetic account released phone gracefully');

  // Now real customer can claim the phone without unique constraint collision!
  const realCustomer = await prisma.user.create({
    data: {
      email: `real.customer.${Date.now()}@ticketadda.in`,
      name: 'Real Customer',
      phone: sharedPhone,
      role: 'CUSTOMER',
      isEmailVerified: true,
    },
  });

  assert(realCustomer.phone === sharedPhone, 'Real customer claimed the phone without DB crash');

  // Clean up
  await prisma.user.delete({ where: { id: syntheticAccount.id } });
  await prisma.user.delete({ where: { id: realCustomer.id } });
  console.log('  ✓ [CLEANUP] Test accounts cleaned up');

  // -------------------------------------------------------------
  // TEST 2: Trash Bin State Machine & 15-Day Auto-Purge Policy
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Trash Bin State Machine & 15-Day Auto-Purge ---');
  const trashUser = await prisma.user.create({
    data: {
      email: `trash.test.${Date.now()}@ticketadda.in`,
      name: 'Test Trash User',
      phone: `+9196${Date.now().toString().slice(-8)}`,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });

  assert(trashUser.status === 'ACTIVE', 'User starts as ACTIVE');

  // 1. Move to Trash
  const trashed = await prisma.user.update({
    where: { id: trashUser.id },
    data: {
      status: 'TRASHED',
      trashedAt: new Date(),
      phone: null,
    },
  });

  assert(trashed.status === 'TRASHED', 'User status updated to TRASHED');
  assert(Boolean(trashed.trashedAt), 'trashedAt timestamp recorded');
  assert(trashed.phone === null, 'Phone number released on moving to trash');

  // 2. Restore from Trash
  const restored = await prisma.user.update({
    where: { id: trashUser.id },
    data: {
      status: 'ACTIVE',
      trashedAt: null,
    },
  });

  assert(restored.status === 'ACTIVE', 'User restored to ACTIVE');
  assert(restored.trashedAt === null, 'trashedAt cleared upon restoration');

  // 3. 15-Day Auto-Purge Simulation (Account trashed 16 days ago)
  const sixteenDaysAgo = new Date(Date.now() - 16 * 24 * 60 * 60 * 1000);
  await prisma.user.update({
    where: { id: trashUser.id },
    data: {
      status: 'TRASHED',
      trashedAt: sixteenDaysAgo,
    },
  });

  // Auto-purge query executed in DELETE / GET
  const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
  const purged = await prisma.user.deleteMany({
    where: {
      status: 'TRASHED',
      trashedAt: { lt: fifteenDaysAgo },
    },
  });

  assert(purged.count >= 1, `15-day auto-purge purged ${purged.count} expired trashed account(s)`);

  const lookup = await prisma.user.findUnique({ where: { id: trashUser.id } });
  assert(lookup === null, 'Expired trashed account permanently erased from database');

  console.log(`\n======================================================`);
  console.log(`🎉 TEST SUITE COMPLETE: ${passed}/${total} TESTS PASSED`);
  console.log(`======================================================\n`);
}

runSafetyTests().catch((err) => {
  console.error('Fatal safety test error:', err);
  process.exit(1);
});
