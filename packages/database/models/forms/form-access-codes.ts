import { pgTable, uuid, index, uniqueIndex, text, integer, timestamp } from "drizzle-orm/pg-core";
import { forms } from "./forms";

export const formAccessCodes = pgTable(
    'form_access_codes',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        formId: uuid('form_id').notNull().references(() => forms.id, { onDelete: 'cascade' }),
        lookupPrefix: text('lookup_prefix').notNull(), // first 4 hex chars of SHA-256(code)
        codeDigest: text('code_digest').notNull(),     // full SHA-256(code) hex string
        codeHash: text('code_hash').notNull(),         // Argon2 hash of the code
        usageLimit: integer('usage_limit'),
        usageCount: integer('usage_count').default(0).notNull(),
        expiresAt: timestamp('expires_at', { mode: "date", withTimezone: true }),
        createdAt: timestamp('created_at', { mode: "date", withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        index('access_code_form_idx').on(t.formId),
        index('access_code_prefix_idx').on(t.formId, t.lookupPrefix),
        uniqueIndex('access_code_digest_idx').on(t.formId, t.codeDigest),
    ]
);

export type SelectFormAccessCode = typeof formAccessCodes.$inferSelect;
export type InsertFormAccessCode = typeof formAccessCodes.$inferInsert;
