import { pgTable, pgEnum, uuid, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { forms } from "../forms/forms";

export const eventTypeEnum = pgEnum('event_type', [
    'form_view', 'field_focus', 'field_blur', 'answer_change',
    'submission_start', 'submission_complete', 'step_enter', 'step_exit',
]);

export const analyticsEvents = pgTable(
    'analytics_events',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        formId: uuid('form_id')
            .notNull()
            .references(() => forms.id, { onDelete: 'cascade' }),
        submissionId: uuid('submission_id'),
        fieldId: uuid('field_id'),
        pageId: uuid('page_id'),
        eventType: eventTypeEnum('event_type').notNull(),
        metadata: jsonb('metadata').default({}),
        createdAt: timestamp('created_at').defaultNow().notNull(),
    },
    (t) => [
        index("ae_form_idx").on(t.formId, t.eventType),
        index("ae_submission_idx").on(t.submissionId),
        index("ae_timestamp_idx").on(t.createdAt),
    ]
);

export type SelectAnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = typeof analyticsEvents.$inferInsert;
