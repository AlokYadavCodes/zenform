import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    integer,
    uniqueIndex,
} from "drizzle-orm/pg-core";

export type VerificationPurpose = "registration" | "password_reset" | "login";

export const verificationChallenges = pgTable(
    "verification_challenges",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        target: varchar("target", { length: 255 }).notNull(),
        purpose: varchar("purpose", { length: 64 }).$type<VerificationPurpose>().notNull(),
        resourceId: uuid("resource_id").notNull(),
        codeHash: text("code_hash").notNull(),
        attempts: integer("attempts").default(0).notNull(),
        expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        uniqueIndex("verification_challenges_target_purpose_idx").on(t.target, t.purpose),
    ]
);

export type SelectVerificationChallenge = typeof verificationChallenges.$inferSelect;
export type InsertVerificationChallenge = typeof verificationChallenges.$inferInsert;
