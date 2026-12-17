import { pgSchema, text, integer, timestamp, jsonb, index } from 'drizzle-orm/pg-core';

// api-service tables live in their own Postgres schema so the auth-service
// (which shares the tenant Neon DB) can migrate without touching api
// tables / sequences, and vice versa. The Worker connects
// with the default search_path; queries against these tables use the
// schema-qualified names emitted by drizzle.
export const apiSchema = pgSchema('api');

export const newlyMeta = apiSchema.table(
  '_newly_meta',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    project_id: text('project_id').notNull(),
    env: text('env').notNull(),
    template_version: text('template_version').notNull(),
  },
  (table) => ({
    projectIdIdx: index('_newly_meta_project_id_idx').on(table.project_id),
  }),
);

export type NewlyMetaRow = typeof newlyMeta.$inferSelect;
export type NewlyMetaInsert = typeof newlyMeta.$inferInsert;

export const kvEntries = apiSchema.table(
  'kv_entries',
  {
    key: text('key').primaryKey(),
    value: jsonb('value'),
    expires_at: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => ({
    expiresAtIdx: index('kv_entries_expires_at_idx').on(table.expires_at),
  }),
);

export type KvEntriesRow = typeof kvEntries.$inferSelect;
export type KvEntriesInsert = typeof kvEntries.$inferInsert;

// App access (src/access): who may see the app's private areas. Roles are free-form
// strings the app picks; 'admin' is the one that manages access.
export const appMembers = apiSchema.table('app_members', {
  user_id: text('user_id').primaryKey(),
  role: text('role').notNull(),
  added_by: text('added_by'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appInvites = apiSchema.table('app_invites', {
  id: text('id').primaryKey(),
  token_hash: text('token_hash').notNull().unique(),
  role: text('role').notNull(),
  // Null when Newly sent it (an admin invite the owner asked for).
  created_by: text('created_by'),
  // Who it was emailed to, for display only: access never matches on email.
  email: text('email'),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  max_uses: integer('max_uses').notNull().default(1),
  uses: integer('uses').notNull().default(0),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appJoinRequests = apiSchema.table('app_join_requests', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().unique(),
  note: text('note'),
  status: text('status', { enum: ['pending', 'approved', 'declined'] }).notNull().default('pending'),
  role: text('role'),
  decided_by: text('decided_by'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  decided_at: timestamp('decided_at', { withTimezone: true }),
});

// Nonces of the platform's signed requests: the primary key makes each request single-use.
export const appPlatformNonces = apiSchema.table('app_platform_nonces', {
  nonce: text('nonce').primaryKey(),
  used_at: timestamp('used_at', { withTimezone: true }).notNull().defaultNow(),
});
