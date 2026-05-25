import { pgTable, pgEnum, uuid, jsonb, text, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { workspaces } from "../workspaces/workspaces";

export const formStatusEnum = pgEnum("form_status", ["draft", "published", "archived"]);

export const forms = pgTable("forms", {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    status: formStatusEnum("status").notNull().default("draft"),
    settings: jsonb("settings").$type<{
        submissionMutability?: "mutable" | "immutable",
        resumePartial?: boolean,
        closeDate?: string,
        themeId?: string,
        access?: {
            type: "public" | "password" | "code" | "authenticated",
            passwordHash?: string,
            ipRestriction?: {
                mode: "single" | "limit",
                maxSubmissionLimit?: number,
            }
        }
    }>().default({}),
    currentVersionId: uuid("current_version_id"),

    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).defaultNow().notNull().$onUpdateFn(()=> new Date()),
}, (t) => [
    index("workspace_idx").on(t.workspaceId),
    uniqueIndex("slug_idx").on(t.workspaceId, t.slug),
]);

export type SelectForm = typeof forms.$inferSelect;
export type InsertForm = typeof forms.$inferInsert;
