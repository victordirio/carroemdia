import { pgTable, text, timestamp, uuid, unique } from 'drizzle-orm/pg-core';
import { users } from './identity.schema';

export const workshops = pgTable('workshops', {
  id: uuid('id').primaryKey().defaultRandom(),
  legalName: text('legal_name').notNull(),
  commercialName: text('commercial_name'),
  countryCode: text('country_code').notNull(),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const workshopMemberships = pgTable('workshop_memberships', {
  id: uuid('id').primaryKey().defaultRandom(),
  workshopId: uuid('workshop_id').notNull().references(() => workshops.id),
  userId: uuid('user_id').notNull().references(() => users.id),
  status: text('status').notNull().default('ACTIVE'),
  invitedAt: timestamp('invited_at', { withTimezone: true }),
  activatedAt: timestamp('activated_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique('workshop_memberships_workshop_user_uidx').on(table.workshopId, table.userId),
]);
