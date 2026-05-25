import { pgTable, uuid, timestamp, text } from "drizzle-orm/pg-core";
import { memberRoleEnum } from "./workspace-members";
import { workspaces } from "./workspaces";

export const workspaceInvitations = pgTable("workspace_invitations", {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: memberRoleEnum('role').notNull().default('viewer'),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdateFn(()=> new Date()),
    
})

export type SelectWorkspaceInvitation = typeof workspaceInvitations.$inferSelect;
export type InsertWorkspaceInvitation = typeof workspaceInvitations.$inferInsert;
