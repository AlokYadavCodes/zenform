import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

export const otpVerificationsTable = pgTable("otp_verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull(),
  otp: varchar("otp", { length: 255 }).notNull(), // stored hashed
  payload: jsonb("payload").notNull(), // signup form data with hashed password
  attempts: integer("attempts").default(0).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SelectOtpVerification = typeof otpVerificationsTable.$inferSelect;
export type InsertOtpVerification = typeof otpVerificationsTable.$inferInsert;
