import { pgTable, pgEnum, uuid, text, integer, boolean, jsonb, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { formPages } from "./form-pages";

export const fieldTypeEnum = pgEnum('field_type', [
    'text', 'email', 'number', 'textarea', 'dropdown', 'radio',
    'checkbox', 'rating', 'file', 'date', 'url', 'phone',
]);

export const formFields = pgTable("form_fields", {
    id: uuid("id").primaryKey().defaultRandom(),
    pageId: uuid("page_id").notNull().references(() => formPages.id),
    type: fieldTypeEnum("type").notNull(),
    title: text('title').notNull(),
    description: text('description'),
    order: integer('order').notNull(),
    required: boolean('required').default(false),
    validation: jsonb('validation').$type<{
        minLength?: number;
        maxLength?: number;
        regex?: string;
        min?: number;
        max?: number;
        allowedFileTypes?: string[];
        maxFileSize?: number;
    }>().default({}),

    properties: jsonb('properties').$type<{
        // Choice types
        options?: { label: string; value: string }[];
        allowOther?: boolean;

        // Rating
        maxRating?: number;

        // Number / slider
        step?: number;

        // Rating | Number
        // "stars" | "emoji" | "number" - for rating
        // "input" | "slider" - for number
        displayAs?: "stars" | "emoji" | "number" | "input" | "slider";

        // Date
        includeTime?: boolean;


        // Text inputs
        placeholder?: string;

        // File
        multiple?: boolean; // allow multiple files

        // General
        defaultValue?: any;
    }>().default({}),

    // Field visibility condition
    conditions: jsonb().$type<{
        action?: 'show' | 'hide';  // default 'show' if omitted
        logic: 'and' | 'or';
        rules: {
            fieldId: string;
            operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty';
            value?: any;
        }[];
    }[]>().default([]),

    createdAt: timestamp('created_at').defaultNow().notNull(),

}, (t)=> [
    uniqueIndex('field_page_order_unique').on(t.pageId, t.order),
])

export type SelectFormField = typeof formFields.$inferSelect;
export type InsertFormField = typeof formFields.$inferInsert;
