/**
 * Seed script (Steps 50 and 229).
 *
 *   npm run seed            → creates/updates the demo users, adds sample recipients if there are none
 *   npm run seed -- --reset → ALSO deletes all recipients, consents and delivery logs first
 *
 * Safe to run many times. Refuses to run in production.
 */
import mongoose from 'mongoose';
import { config } from '../src/shared/config';
import { connectDatabase, disconnectDatabase } from '../src/shared/db/connect';
import { UserModel } from '../src/modules/auth/auth.model';
import { RecipientModel } from '../src/modules/recipient/recipient.model';
import { ConsentModel } from '../src/modules/consent/consent.model';
import { DeliveryLogModel } from '../src/modules/delivery/delivery.model';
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

const FIRST_NAMES = ['Ana', 'Bo', 'Carla', 'Dev', 'Eve', 'Farah', 'Gus', 'Hana', 'Ivan', 'Jade'];
const LAST_NAMES = ['Ruiz', 'Chen', 'Diaz', 'Patel', 'Martin'];
const TAG_SETS = [
  ['vip'],
  ['newsletter'],
  ['vip', 'newsletter'],
  ['trial'],
  [],
  ['partner', 'vip'],
];
const SAMPLE_SIZE = 50;

async function seedUsers(): Promise<void> {
  for (const seedUser of SEED_USERS) {
    const passwordHash = await hashPassword(seedUser.password);
    await UserModel.updateOne(
      { email: seedUser.email },
      { $set: { name: seedUser.name, role: seedUser.role, passwordHash } },
      { upsert: true },
    );
    console.log(`User ${seedUser.role}: ${seedUser.email} / ${seedUser.password}`);
  }
}

async function seedRecipients(): Promise<void> {
  if ((await RecipientModel.countDocuments()) > 0) {
    console.log(
      'Recipients already exist — skipped. Use "npm run seed -- --reset" to start fresh.',
    );
    return;
  }

  const now = Date.now();
  const recipients = Array.from({ length: SAMPLE_SIZE }, (_, index) => {
    const first = FIRST_NAMES[index % FIRST_NAMES.length] ?? 'Person';
    const last = LAST_NAMES[Math.floor(index / FIRST_NAMES.length) % LAST_NAMES.length] ?? 'Sample';
    return {
      name: `${first} ${last}`,
      email: `${first}.${last}.${index + 1}@example.com`.toLowerCase(),
      // Every third recipient has no phone, so SMS failures can be demonstrated.
      ...(index % 3 === 0 ? {} : { phone: `+1555${String(1_000_000 + index).slice(1)}` }),
      tags: TAG_SETS[index % TAG_SETS.length] ?? [],
      // Spread over the last 50 days, so the date filter has something to show.
      createdAt: new Date(now - index * 24 * 60 * 60 * 1000),
    };
  });
  const inserted = await RecipientModel.insertMany(recipients);
  console.log(`Recipients: ${inserted.length} created`);

  // Every 7th recipient has unsubscribed from SMS (to demonstrate "skipped").
  const optOuts = inserted
    .filter((_, index) => index % 7 === 0)
    .map((recipient) => ({ recipientId: recipient._id, channel: 'sms' as const, optedIn: false }));
  await ConsentModel.insertMany(optOuts);
  console.log(`Consents: ${optOuts.length} recipients opted out of SMS`);
}

async function main(): Promise<void> {
  if (config.isProduction) {
    throw new Error('Refusing to run the seed script in production.');
  }
  await connectDatabase(config.mongoUri);

  if (process.argv.includes('--reset')) {
    await Promise.all([
      RecipientModel.deleteMany({}),
      ConsentModel.deleteMany({}),
      DeliveryLogModel.deleteMany({}),
    ]);
    console.log('Reset: recipients, consents and delivery logs deleted');
  }

  await seedUsers();
  await seedRecipients();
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
