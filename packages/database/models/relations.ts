import { relations } from "drizzle-orm";
import { users } from "./users";
import { authSessions } from "./auth-sessions";
import { workspaceMembers } from "../schema";
import { workspaces } from "../schema";
import { forms } from "../schema";
import { formVersions } from "../schema";
import { formPages } from "../schema";
import { formFields } from "../schema";
import { formAccessCodes } from "../schema";
import { submissions } from "../schema";
import { submissionAnswers } from "../schema";
import { analyticsEvents } from "../schema";

export const usersRelations = relations(users, ({ many }) => ({
  authSessions: many(authSessions),
  workspaceMembers: many(workspaceMembers),
}));

export const authSessionsRelations = relations(authSessions, ({ one }) => ({
  user: one(users, { fields: [authSessions.userId], references: [users.id] }),
}));

export const workspacesRelations = relations(workspaces, ({ many, one }) => ({
  members: many(workspaceMembers),
  forms: many(forms),
  creator: one(users, { fields: [workspaces.createdBy], references: [users.id] }),
}));

export const workspaceMembersRelations = relations(workspaceMembers, ({ one }) => ({
  workspace: one(workspaces, { fields: [workspaceMembers.workspaceId], references: [workspaces.id] }),
  user: one(users, { fields: [workspaceMembers.userId], references: [users.id] }),
}));

export const formsRelations = relations(forms, ({ one, many }) => ({
  workspace: one(workspaces, { fields: [forms.workspaceId], references: [workspaces.id] }),
  currentVersion: one(formVersions, { fields: [forms.currentVersionId], references: [formVersions.id] }),
  versions: many(formVersions),
  accessCodes: many(formAccessCodes),
  submissions: many(submissions),
  analyticsEvents: many(analyticsEvents),
}));

export const formVersionsRelations = relations(formVersions, ({ one, many }) => ({
  form: one(forms, { fields: [formVersions.formId], references: [forms.id] }),
  pages: many(formPages),
  submissions: many(submissions),
}));

export const formPagesRelations = relations(formPages, ({ one, many }) => ({
  version: one(formVersions, { fields: [formPages.versionId], references: [formVersions.id] }),
  fields: many(formFields),
}));

export const formFieldsRelations = relations(formFields, ({ one, many }) => ({
  page: one(formPages, { fields: [formFields.pageId], references: [formPages.id] }),
  answers: many(submissionAnswers),
}));

export const formAccessCodesRelations = relations(formAccessCodes, ({ one }) => ({
  form: one(forms, { fields: [formAccessCodes.formId], references: [forms.id] }),
}));

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  form: one(forms, { fields: [submissions.formId], references: [forms.id] }),
  version: one(formVersions, { fields: [submissions.versionId], references: [formVersions.id] }),
  answers: many(submissionAnswers),
  events: many(analyticsEvents),
}));

export const submissionAnswersRelations = relations(submissionAnswers, ({ one }) => ({
  submission: one(submissions, { fields: [submissionAnswers.submissionId], references: [submissions.id] }),
  field: one(formFields, { fields: [submissionAnswers.fieldId], references: [formFields.id] }),
}));

export const analyticsEventsRelations = relations(analyticsEvents, ({ one }) => ({
  form: one(forms, { fields: [analyticsEvents.formId], references: [forms.id] }),
  submission: one(submissions, { fields: [analyticsEvents.submissionId], references: [submissions.id] }),
}));
