import { pgTable, uuid, integer, text, jsonb, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { forms } from "./forms";

export const formVersions = pgTable("form_versions", {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id").notNull().references(()=> forms.id, { onDelete: "cascade"}),
    versionNumber: integer("version_number").notNull(),
    label: text("label"), // human readable label
    setings: jsonb("settings").$type<{
        displayMode?: "single_page" | "multi_page" | "one_question_at_a_time",
        submitText?: string // when single page
        showProgressBar?: boolean,
    }>().default({}),

    createdAt: timestamp("created_at", {mode: "date", withTimezone: true}).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", {mode: "date", withTimezone: true}).defaultNow().notNull().$onUpdateFn(()=> new Date()),
    
}, (t)=> [
    uniqueIndex("form_version_unique").on(t.formId, t.versionNumber),
])


export type SelectFormVersion = typeof formVersions.$inferSelect;
export type InsertFormVersion = typeof formVersions.$inferInsert;