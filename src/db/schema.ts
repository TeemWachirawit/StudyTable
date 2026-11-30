import {
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
  integer,
  jsonb,
  primaryKey,
  foreignKey,
  index,
} from "drizzle-orm/pg-core";
import type { SubjectColor } from "@/lib/colors";

/**
 * Users & Authentication Tables (NextAuth / Auth.js + Credentials)
 */
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
users.enableRLS();

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ]
);
accounts.enableRLS();

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});
sessions.enableRLS();

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);
verificationTokens.enableRLS();

/**
 * StudyTable Domain Tables (Subjects, Chapters, StudyBlocks, Exams)
 */
export const subjects = pgTable(
  "subjects",
  {
    id: text("id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").$type<SubjectColor>().notNull(),
    emoji: text("emoji"),
    studySeconds: integer("study_seconds").default(0).notNull(),
    position: integer("position").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] })]
).enableRLS();

export const chapters = pgTable(
  "chapters",
  {
    id: text("id").notNull(),
    subjectId: text("subject_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").default(false).notNull(),
    position: integer("position").default(0).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("chapters_user_id_subject_id_idx").on(t.userId, t.subjectId),
    foreignKey({
      columns: [t.userId, t.subjectId],
      foreignColumns: [subjects.userId, subjects.id],
    }).onDelete("cascade"),
  ]
).enableRLS();

export const studyBlocks = pgTable(
  "study_blocks",
  {
    id: text("id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").notNull(),
    day: integer("day").notNull(),
    startHour: integer("start_hour").notNull(),
    startMinute: integer("start_minute").default(0).notNull(),
    endHour: integer("end_hour"),
    endMinute: integer("end_minute").default(0).notNull(),
    duration: integer("duration").notNull(),
    topic: text("topic").default("").notNull(),
    type: text("type").default("study").notNull(),
    location: text("location").default("").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("study_blocks_user_id_subject_id_idx").on(t.userId, t.subjectId),
    foreignKey({
      columns: [t.userId, t.subjectId],
      foreignColumns: [subjects.userId, subjects.id],
    }).onDelete("cascade"),
  ]
).enableRLS();

export const exams = pgTable(
  "exams",
  {
    id: text("id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: text("subject_id"),
    title: text("title").notNull(),
    date: text("date").notNull(),
    time: text("time").default("").notNull(),
    chapterIds: jsonb("chapter_ids").$type<string[]>().default([]).notNull(),
    extraTopics: jsonb("extra_topics").$type<string[]>().default([]).notNull(),
    notes: text("notes").default("").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("exams_user_id_subject_id_idx").on(t.userId, t.subjectId),
    foreignKey({
      columns: [t.userId, t.subjectId],
      foreignColumns: [subjects.userId, subjects.id],
    }).onDelete("cascade"),
  ]
).enableRLS();

export const dailyTodos = pgTable(
  "daily_todos",
  {
    id: text("id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    subjectId: text("subject_id"),
    chapterIds: jsonb("chapter_ids").$type<string[]>().default([]).notNull(),
    title: text("title").notNull(),
    done: boolean("done").default(false).notNull(),
    sourceBlockId: text("source_block_id"),
    position: integer("position").default(0).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("daily_todos_user_id_date_idx").on(t.userId, t.date),
  ]
).enableRLS();

export const examPracticeLogs = pgTable(
  "exam_practice_logs",
  {
    id: text("id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    paperId: text("paper_id").notNull(),
    score: integer("score"),
    maxScore: integer("max_score").default(100).notNull(),
    practicedAt: text("practiced_at").notNull(),
    customUrl: text("custom_url").default("").notNull(),
    notes: text("notes").default("").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("exam_practice_logs_user_id_paper_id_idx").on(t.userId, t.paperId),
  ]
).enableRLS();

export const feedbackReports = pgTable(
  "feedback_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    pagePath: text("page_path").default("").notNull(),
    contactEmail: text("contact_email").default("").notNull(),
    userAgent: text("user_agent").default("").notNull(),
    status: text("status").default("open").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("feedback_reports_created_at_idx").on(t.createdAt)]
).enableRLS();

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type DbSubject = typeof subjects.$inferSelect;
export type DbChapter = typeof chapters.$inferSelect;
export type DbStudyBlock = typeof studyBlocks.$inferSelect;
export type DbExam = typeof exams.$inferSelect;
export type DbDailyTodo = typeof dailyTodos.$inferSelect;
export type DbExamPracticeLog = typeof examPracticeLogs.$inferSelect;
export type DbFeedbackReport = typeof feedbackReports.$inferSelect;
