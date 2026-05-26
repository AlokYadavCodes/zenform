import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";

export const pendingRegistrations = pgTable(
    "pending_registrations",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        firstName: varchar("first_name", { length: 80 }).notNull(),
        lastName: varchar("last_name", { length: 80 }).notNull(),
        email: varchar("email", { length: 255 }).notNull(),
        passwordHash: text("password_hash").notNull(),
        expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).defaultNow().notNull().$onUpdateFn(() => new Date()),
    },
    (t) => [
        uniqueIndex("pending_registrations_email_idx").on(t.email),
    ]
);

export type SelectPendingRegistration = typeof pendingRegistrations.$inferSelect;
export type InsertPendingRegistration = typeof pendingRegistrations.$inferInsert;
