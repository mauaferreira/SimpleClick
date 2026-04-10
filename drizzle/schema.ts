import { integer, sqliteTable, text, real } from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";

// ─── Espaços (Workspaces) ────────────────────────────────────────────────────
export const espacos = sqliteTable("espacos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").notNull().default("#6366f1"),
  ownerId: integer("ownerId").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type Espaco = typeof espacos.$inferSelect;
export type InsertEspaco = typeof espacos.$inferInsert;

export const espacoMembros = sqliteTable("espacoMembros", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  espacoId: integer("espacoId").notNull(),
  userId: integer("userId").notNull(),
  role: text("role", { enum: ["owner", "admin", "member"] }).default("member").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type EspacoMembro = typeof espacoMembros.$inferSelect;
export type InsertEspacoMembro = typeof espacoMembros.$inferInsert;

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status", { enum: ["active", "archived"] }).default("active").notNull(),
  ownerId: integer("ownerId").notNull(),
  espacoId: integer("espacoId"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

export const projectMembers = sqliteTable("projectMembers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("projectId").notNull(),
  userId: integer("userId").notNull(),
  role: text("role", { enum: ["owner", "member"] }).default("member").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type ProjectMember = typeof projectMembers.$inferSelect;
export type InsertProjectMember = typeof projectMembers.$inferInsert;

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("projectId").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["todo", "in_progress", "in_review", "done"] }).default("todo").notNull(),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] }).default("medium").notNull(),
  assignedToId: integer("assignedToId"),
  startDate: integer("startDate", { mode: "timestamp" }),
  dueDate: integer("dueDate", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

export const subtasks = sqliteTable("subtasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull(),
  title: text("title").notNull(),
  status: text("status", { enum: ["todo", "done"] }).default("todo").notNull(),
  assignedToId: integer("assignedToId"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type Subtask = typeof subtasks.$inferSelect;
export type InsertSubtask = typeof subtasks.$inferInsert;

export const comments = sqliteTable("comments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull(),
  userId: integer("userId").notNull(),
  content: text("content").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

export const tasksWorkload = sqliteTable("tasksWorkload", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull().unique(),
  estimatedHours: real("estimatedHours"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type TaskWorkload = typeof tasksWorkload.$inferSelect;
export type InsertTaskWorkload = typeof tasksWorkload.$inferInsert;

export const userCapacity = sqliteTable("userCapacity", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  period: text("period", { enum: ["day", "week", "month", "year"] }).default("month").notNull(),
  availableHours: real("availableHours").notNull(),
  startDate: integer("startDate", { mode: "timestamp" }).notNull(),
  endDate: integer("endDate", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(strftime('%s', 'now'))`).notNull(),
});

export type UserCapacity = typeof userCapacity.$inferSelect;
export type InsertUserCapacity = typeof userCapacity.$inferInsert;


export const usersRelationsUpdated = relations(users, ({ many }) => ({
  projects: many(projects),
  projectMembers: many(projectMembers),
  assignedTasks: many(tasks),
  assignedSubtasks: many(subtasks),
  comments: many(comments),
  capacity: many(userCapacity),
  ownedEspacos: many(espacos),
  espacoMembros: many(espacoMembros),
}));

export const espacosRelations = relations(espacos, ({ one, many }) => ({
  owner: one(users, {
    fields: [espacos.ownerId],
    references: [users.id],
  }),
  membros: many(espacoMembros),
  listas: many(projects),
}));

export const espacoMembrosRelations = relations(espacoMembros, ({ one }) => ({
  espaco: one(espacos, {
    fields: [espacoMembros.espacoId],
    references: [espacos.id],
  }),
  user: one(users, {
    fields: [espacoMembros.userId],
    references: [users.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.ownerId],
    references: [users.id],
  }),
  espaco: one(espacos, {
    fields: [projects.espacoId],
    references: [espacos.id],
  }),
  members: many(projectMembers),
  tasks: many(tasks),
}));

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id],
  }),
}));

export const tasksRelationsUpdated = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  assignedTo: one(users, {
    fields: [tasks.assignedToId],
    references: [users.id],
  }),
  subtasks: many(subtasks),
  comments: many(comments),
  workload: one(tasksWorkload, {
    fields: [tasks.id],
    references: [tasksWorkload.taskId],
  }),
}));

export const subtasksRelations = relations(subtasks, ({ one }) => ({
  task: one(tasks, {
    fields: [subtasks.taskId],
    references: [tasks.id],
  }),
  assignedTo: one(users, {
    fields: [subtasks.assignedToId],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const tasksWorkloadRelations = relations(tasksWorkload, ({ one }) => ({
  task: one(tasks, {
    fields: [tasksWorkload.taskId],
    references: [tasks.id],
  }),
}));

export const userCapacityRelations = relations(userCapacity, ({ one }) => ({
  user: one(users, {
    fields: [userCapacity.userId],
    references: [users.id],
  }),
}));
