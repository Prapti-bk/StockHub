require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email    = process.env.SEED_ADMIN_EMAIL    || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'changeme123';
  const name     = process.env.SEED_ADMIN_NAME     || 'Admin';

  const existing = await prisma.admin.findUnique({ where: { email } });
  const hashed   = await bcrypt.hash(password, 10);

  if (existing) {
    await prisma.admin.update({
      where: { email },
      data:  { name, password: hashed, role: 'SUPER_ADMIN', status: 'approved' },
    });
    console.log('✅ Super Admin updated:', email);
  } else {
    await prisma.admin.create({
      data: { name, email, password: hashed, role: 'SUPER_ADMIN', status: 'approved' },
    });
    console.log('✅ Super Admin created:', email);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
