import { pgTable, uuid, text, uniqueIndex, index } from "drizzle-orm/pg-core";
import { submissions } from "./submissions";
import { formFields } from "../forms/form-fields";

export const submissionAnswers = pgTable(
    'submission_answers',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        submissionId: uuid('submission_id')
            .notNull()
            .references(() => submissions.id, { onDelete: 'cascade' }),
        fieldId: uuid('field_id')
            .notNull()
            .references(() => formFields.id, { onDelete: 'cascade' }),
        value: text('value'),
        valueType: text('value_type').default('string'),
    },
    (t) => [
        uniqueIndex("answer_sub_field_idx").on(t.submissionId, t.fieldId),
        index("answer_field_idx").on(t.fieldId),
        index("answer_value_idx").on(t.value),
    ]
);

export type SelectSubmissionAnswer = typeof submissionAnswers.$inferSelect;
export type InsertSubmissionAnswer = typeof submissionAnswers.$inferInsert;
