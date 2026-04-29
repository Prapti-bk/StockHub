require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email    = process.env.SEED_ADMIN_EMAIL    || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'changeme123';
  const name     = process.env.SEED_ADMIN_NAME     || 'Admin';

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    await prisma.admin.delete({ where: { email } });
    console.log('🗑️  Removed old admin, recreating...');
  }

  const hashed = await bcrypt.hash(password, 10);
  const admin = await prisma.admin.create({
    data: {
      name,
      email,
      password: hashed,
      role:     'SUPER_ADMIN',   // seed always creates the super admin
      status:   'approved',      // super admin is pre-approved
    },
  });

  console.log('✅ Super Admin created:');
  console.log('   Name  :', admin.name);
  console.log('   Email :', admin.email);
  console.log('   Role  :', admin.role);
  console.log('   Status:', admin.status);
}

main().catch(console.error).finally(() => prisma.$disconnect());
