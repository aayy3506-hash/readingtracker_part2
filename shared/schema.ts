import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, index, jsonb, real, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const authSessions = pgTable(
  "auth_sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const books = pgTable("books", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  title: text("title").notNull(),
  author: text("author").notNull(),
  coverUrl: text("cover_url"),
  totalTime: integer("total_time").notNull().default(0),
  lastRead: timestamp("last_read"),
  status: text("status").notNull().default('reading'),
  color: text("color"),
  review: text("review"),
  rating: real("rating"),
  series: text("series"),
  seriesOrder: integer("series_order"),
  genres: text("genres").array(),
  language: text("language"),
  hidden: boolean("hidden").default(false),
  format: text("format"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const readingSessions = pgTable("reading_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  bookId: varchar("book_id").notNull().references(() => books.id, { onDelete: 'cascade' }),
  duration: integer("duration").notNull(),
  date: timestamp("date").notNull().defaultNow(),
});

export const genres = pgTable("genres", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  color: text("color").notNull().default('#6366f1'),
});

export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default('default'),
  streakGoalMinutes: integer("streak_goal_minutes").notNull().default(5),
  primaryColor: text("primary_color").notNull().default('#1e3a5f'),
  feedbackFormUrl: text("feedback_form_url"),
  multiLanguageEnabled: text("multi_language_enabled").notNull().default('false'),
  languages: text("languages").array(),
  competitionEnabled: text("competition_enabled").notNull().default('false'),
});

export const inviteCodes = pgTable("invite_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(),
  userId: varchar("user_id").notNull(),
  usedBy: varchar("used_by"),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const friendships = pgTable("friendships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  friendId: varchar("friend_id").notNull(),
  status: text("status").notNull().default('pending'),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFriendshipSchema = createInsertSchema(friendships).omit({
  id: true,
  createdAt: true,
});

export const insertInviteCodeSchema = createInsertSchema(inviteCodes).omit({
  id: true,
  createdAt: true,
  usedBy: true,
  usedAt: true,
});

export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  createdAt: true,
});

export const insertSessionSchema = createInsertSchema(readingSessions).omit({
  id: true,
  date: true,
});

export const insertGenreSchema = createInsertSchema(genres).omit({
  id: true,
});

export const insertSettingsSchema = createInsertSchema(settings);

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Book = typeof books.$inferSelect;
export type InsertBook = z.infer<typeof insertBookSchema>;
export type Session = typeof readingSessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Genre = typeof genres.$inferSelect;
export type InsertGenre = z.infer<typeof insertGenreSchema>;
export type Settings = typeof settings.$inferSelect;
export type Friendship = typeof friendships.$inferSelect;
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;
export type InviteCode = typeof inviteCodes.$inferSelect;
export type InsertInviteCode = z.infer<typeof insertInviteCodeSchema>;
