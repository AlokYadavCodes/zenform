import { pgTable, uuid, text, integer, jsonb, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { formVersions } from "./form-versions";

export const formPages = pgTable("form_pages", {
    id: uuid("id").primaryKey().defaultRandom(),
    versionId: uuid("version_id").notNull().references(() => formVersions.id, { onDelete: "cascade" }),
    title: text('title'),
    description: text('description'),
    order: integer('order').notNull(),
    buttonLabel: text('button_label'),

    // branching rule: for multi-page and one-question-at-a-time (ignore for single page mode)
    // branching rules is an array: the overall condition is evaluated sequentially using an OR operator, i.e. if any of the rules evaluate true, the target page is shown

    branchingRules: jsonb('branching_rules').$type<{
        logic: 'and' | 'or';
        rules: {
            fieldId: string;       // must be a field on this page
            operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty';
            value?: any;
        }[];
        targetPageId: string;    // page to jump to if rules evaluates true
    }[]>().default([]),


    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).defaultNow().notNull().$onUpdateFn(() => new Date()),
}, (t) => [
    uniqueIndex("page_version_order_unique").on(t.versionId, t.order),
])

export type SelectFormPage = typeof formPages.$inferSelect;
export type InsertFormPage = typeof formPages.$inferInsert;
