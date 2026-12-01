/**
 * Seed script (Step 50): creates the two demo users.
 * Run with: npm run seed
 * Safe to run many times — it upserts by email and resets the demo passwords.
 */
import mongoose from 'mongoose';
import { config } from '../src/shared/config';
import { connectDatabase, disconnectDatabase } from '../src/shared/db/connect';
import { UserModel } from '../src/modules/auth/auth.model';
import { hashPassword } from '../src/shared/utils/password';
import type { UserRole } from '../src/modules/auth/auth.types';

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const SEED_USERS: SeedUser[] = [
  { name: 'Admin User', email: 'admin@example.com', password: 'Admin@12345', role: 'admin' },
  { name: 'Viewer User', email: 'viewer@example.com', password: 'Viewer@12345', role: 'viewer' },
];

async function seedUsers(): Promise<void> {
  for (const seedUser of SEED_USERS) {
    const passwordHash = await hashPassword(seedUser.password);
    await UserModel.updateOne(
      { email: seedUser.email },
      { $set: { name: seedUser.name, role: seedUser.role, passwordHash } },
      { upsert: true },
    );
    console.log(`Seeded ${seedUser.role}: ${seedUser.email} / ${seedUser.password}`);
  }
}

async function main(): Promise<void> {
  if (config.isProduction) {
    throw new Error('Refusing to run the seed script in production.');
  }
  await connectDatabase(config.mongoUri);
  await seedUsers();
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
  });
