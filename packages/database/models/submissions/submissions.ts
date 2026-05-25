import { pgTable, pgEnum, uuid, text, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { forms } from "../forms/forms";
import { formVersions } from "../forms/form-versions";

export const submissionStatusEnum = pgEnum('submission_status', ['in_progress', 'completed']);

export const submissions = pgTable(
  'submissions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    formId: uuid('form_id')
      .notNull()
      .references(() => forms.id, { onDelete: 'cascade' }),
    versionId: uuid('version_id')
      .notNull()
      .references(() => formVersions.id),
    status: submissionStatusEnum('status').notNull().default('in_progress'),
    token: text('token').unique(), // for in_progress submissions
    startedAt: timestamp('started_at', { mode: "date", withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { mode: "date", withTimezone: true }),
    metadata: jsonb('metadata').$type<{
      ip?: string;
      userAgent?: string;
      referrer?: string;
      country?: string;
    }>().default({}),
  },
  (t) => [
    index("submission_form_idx").on(t.formId),
    index("submission_version_idx").on(t.versionId),
    index("submission_token_idx").on(t.token),
  ]
);

export type SelectSubmisssion = typeof submissions.$inferSelect;
export type InsertSubmisssion = typeof submissions.$inferInsert;


