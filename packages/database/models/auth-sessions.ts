import {
    pgTable,
    uuid,
    text,
    timestamp,
    uniqueIndex,
    index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const authSessions = pgTable(
    "auth_sessions",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        tokenHash: text("token_hash").notNull(),
        expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).defaultNow().notNull().$onUpdateFn(() => new Date()),
    },
    (t) => [
        uniqueIndex("auth_sessions_token_hash_idx").on(t.tokenHash),
        index("auth_sessions_user_idx").on(t.userId),
        index("auth_sessions_expires_at_idx").on(t.expiresAt),
    ],
);

export type SelectAuthSession = typeof authSessions.$inferSelect;
export type InsertAuthSession = typeof authSessions.$inferInsert;
