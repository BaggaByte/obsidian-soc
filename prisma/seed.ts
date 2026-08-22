import { prisma } from '../src/server/services/prisma';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

async function main() {
  console.log('🌱 Seeding OBSIDIAN SOC database...');

  const hash = (password: string) => bcrypt.hash(password, SALT_ROUNDS);

  // ─── Users ──────────────────────────────────────────────────────────────
  // IMPORTANT: Change these default passwords immediately after first login!
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: await hash('ChangeMe@Admin1!'),
      name: 'Chief Security Officer',
      role: 'admin',
    },
  });

  await prisma.user.upsert({
    where: { username: 'analyst' },
    update: {},
    create: {
      username: 'analyst',
      password: await hash('ChangeMe@Analyst1!'),
      name: 'Tier-2 SOC Analyst',
      role: 'analyst',
    },
  });

  await prisma.user.upsert({
    where: { username: 'viewer' },
    update: {},
    create: {
      username: 'viewer',
      password: await hash('ChangeMe@Viewer1!'),
      name: 'Read-Only Auditor',
      role: 'viewer',
    },
  });

  console.log('✅ Users seeded (3 users with bcrypt-hashed passwords)');
  console.log('');
  console.log('⚠️  IMPORTANT: Change default passwords immediately!');
  console.log('   admin:   ChangeMe@Admin1!');
  console.log('   analyst: ChangeMe@Analyst1!');
  console.log('   viewer:  ChangeMe@Viewer1!');
}

main()
  .then(() => {
    console.log('🎉 Seed complete.');
  })
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
