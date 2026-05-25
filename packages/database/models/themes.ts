import { pgTable, uuid, text, jsonb, boolean, timestamp } from "drizzle-orm/pg-core";

export const themes = pgTable("themes", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    config: jsonb("config").notNull(),
    isDefault: boolean("is_default").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SelectTheme = typeof themes.$inferSelect;
export type InsertTheme = typeof themes.$inferInsert;
