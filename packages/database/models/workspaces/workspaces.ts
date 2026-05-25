import { pgEnum, pgTable, text, uuid, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users";

export const workspaceTypeEnum = pgEnum("workspace_type", ["personal", "team"]);

export const workspaces = pgTable("workspaces", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    type: workspaceTypeEnum("type").notNull().default("personal"),
    createdBy: uuid("created_by").notNull().references(() => users.id),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).defaultNow().notNull().$onUpdateFn(()=> new Date()),
    
})

export type SelectWorkspace = typeof workspaces.$inferSelect;
export type InsertWorkspace = typeof workspaces.$inferInsert;
