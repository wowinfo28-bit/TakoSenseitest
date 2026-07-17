import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

// A teaching session: the user picks a topic and teaches Tako.
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  difficulty: text("difficulty").notNull().default("Balanced"),
  understanding: integer("understanding").notNull().default(0),
  concepts: jsonb("concepts").notNull().default([]), // Array of { label: string, unlocked: boolean }
  // "active" while teaching, "completed" once the report has been generated.
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Final learning report for a session, produced by the evaluator.
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  score: integer("score").notNull(), // preparedness score 0-100
  readiness: text("readiness").notNull(), // "Not Ready" | "Building" | "Almost Ready" | "Ready"
  breakdown: jsonb("breakdown").notNull(), // { accuracy, coverage, clarity, misconceptions, questionResponse }
  strengths: jsonb("strengths").notNull(), // string[]
  misunderstandings: jsonb("misunderstandings").notNull(), // { issue, better }[]
  conceptStatuses: jsonb("concept_statuses").notNull(), // { name, status }[]
  bestExplanation: text("best_explanation").notNull(),
  takoSummary: text("tako_summary").notNull(),
  nextSteps: jsonb("next_steps").notNull(), // string[]
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Messages exchanged between the user (teacher) and Tako (student).
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // "user" | "tako"
  content: text("content").notNull(),
  // Optional metadata: gaps identified, question kind, etc.
  meta: jsonb("meta"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
