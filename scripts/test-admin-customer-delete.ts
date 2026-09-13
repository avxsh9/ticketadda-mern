import { prisma } from '../src/lib/prisma';
import { signJwtToken } from '../src/lib/jwt';

async function testAdminDelete() {
  console.log('Testing Admin Customer Delete & Restore API directly...\n');

  // 1. Get an admin user
  const admin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
  });

  if (!admin) {
    console.error('No super admin found!');
    return;
  }

  const token = signJwtToken({
    userId: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role as any,
  });

  // 2. Create a dummy test customer to delete
  const testCustomer = await prisma.user.create({
    data: {
      email: `dummy.del.${Date.now()}@example.com`,
      name: 'Dummy Delete Target',
      phone: `+9195${Date.now().toString().slice(-8)}`,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });

  console.log('Created test customer:', testCustomer.id, testCustomer.email);

  // 3. Test TRASH action
  const trashRes = await fetch(`http://localhost:3000/api/admin/customers?id=${testCustomer.id}&action=TRASH`, {
    method: 'DELETE',
    headers: {
      'Cookie': `ticketadda_session=${token}`,
    },
  });

  const trashData = await trashRes.json();
  console.log('Trash Response:', trashRes.status, trashData);

  const checkTrashed = await prisma.user.findUnique({ where: { id: testCustomer.id } });
  console.log('DB status after trash:', checkTrashed?.status, 'phone:', checkTrashed?.phone);

  // 4. Test RESTORE action
  const restoreRes = await fetch(`http://localhost:3000/api/admin/customers?id=${testCustomer.id}&action=RESTORE`, {
    method: 'DELETE',
    headers: {
      'Cookie': `ticketadda_session=${token}`,
    },
  });

  const restoreData = await restoreRes.json();
  console.log('Restore Response:', restoreRes.status, restoreData);

  const checkRestored = await prisma.user.findUnique({ where: { id: testCustomer.id } });
  console.log('DB status after restore:', checkRestored?.status);

  // 5. Test PERMANENT DELETE action
  const permRes = await fetch(`http://localhost:3000/api/admin/customers?id=${testCustomer.id}&action=PERMANENT`, {
    method: 'DELETE',
    headers: {
      'Cookie': `ticketadda_session=${token}`,
    },
  });

  const permData = await permRes.json();
  console.log('Permanent Delete Response:', permRes.status, permData);

  const checkDeleted = await prisma.user.findUnique({ where: { id: testCustomer.id } });
  console.log('DB lookup after permanent delete:', checkDeleted);
}

testAdminDelete().catch(console.error);
