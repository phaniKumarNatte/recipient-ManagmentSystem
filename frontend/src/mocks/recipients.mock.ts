import type { Recipient } from '../types/recipient.types';

/** Sample data for building the list UI before the API exists, and for tests (Step 113). */
export const mockRecipients: Recipient[] = [
  { id: 'r1', name: 'Ana Ruiz', email: 'ana@example.com', phone: '+15551234567', tags: ['vip', 'newsletter'], createdAt: '2026-01-10T10:00:00.000Z', updatedAt: '2026-01-10T10:00:00.000Z' },
  { id: 'r2', name: 'Bo Chen', email: 'bo@example.com', tags: ['newsletter'], createdAt: '2026-01-09T10:00:00.000Z', updatedAt: '2026-01-09T10:00:00.000Z' },
  { id: 'r3', name: 'Carla Diaz', email: 'carla@example.com', phone: '+447700900123', tags: [], createdAt: '2026-01-08T10:00:00.000Z', updatedAt: '2026-01-08T10:00:00.000Z' },
  { id: 'r4', name: 'Dev Patel', email: 'dev@example.com', phone: '+919876543210', tags: ['vip'], createdAt: '2026-01-07T10:00:00.000Z', updatedAt: '2026-01-07T10:00:00.000Z' },
  { id: 'r5', name: 'Eve Martin', email: 'eve@example.com', tags: ['trial'], createdAt: '2026-01-06T10:00:00.000Z', updatedAt: '2026-01-06T10:00:00.000Z' },
];
