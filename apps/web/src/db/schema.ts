import { boolean, date, integer, jsonb, pgTable, real, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------------- Better Auth core tables ----------------
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("client"), // client | coach | owner
  plan: text("plan").notNull().default("free"), // free | pro | coaching
  coachId: text("coach_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------- Stride ----------------
export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  goal: text("goal"),
  experience: text("experience"),
  equipment: text("equipment"),
  daysPerWeek: integer("days_per_week"),
  sessionLength: integer("session_length"),
  heightCm: integer("height_cm"),
  startWeightKg: real("start_weight_kg"),
  calories: integer("calories"),
  proteinG: integer("protein_g"),
  carbsG: integer("carbs_g"),
  fatG: integer("fat_g"),
  reminderTime: text("reminder_time").default("07:00"),
  checkinDay: integer("checkin_day").default(6), // 0 = Monday
  notifications: jsonb("notifications").$type<{ workouts: boolean; checkins: boolean; messages: boolean }>().default({ workouts: true, checkins: true, messages: true }),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
});

export const exercises = pgTable("exercises", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  equipment: text("equipment").notNull(),
  level: text("level").notNull(),
  works: text("works").notNull(),
  steps: jsonb("steps").$type<string[]>().notNull(),
  alternatives: jsonb("alternatives").$type<string[]>().notNull().default([]),
  videoUrl: text("video_url"),
  timed: boolean("timed").notNull().default(false),
  createdBy: text("created_by"),
  createdAt: createdAt(),
});

export const programmes = pgTable("programmes", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  goal: text("goal").notNull(),
  equipment: text("equipment").notNull(),
  level: text("level").notNull(),
  weeks: integer("weeks").notNull(),
  daysPerWeek: integer("days_per_week").notNull(),
  sessionLength: integer("session_length").notNull(),
  coverColor: text("cover_color").notNull().default("#15171C"),
  coachId: text("coach_id"),
  createdAt: createdAt(),
});

export const programmeWeeks = pgTable("programme_weeks", {
  id: id(),
  programmeId: text("programme_id").notNull().references(() => programmes.id, { onDelete: "cascade" }),
  weekNo: integer("week_no").notNull(),
}, (t) => [uniqueIndex("programme_week_uq").on(t.programmeId, t.weekNo)]);

export const programmeDays = pgTable("programme_days", {
  id: id(),
  weekId: text("week_id").notNull().references(() => programmeWeeks.id, { onDelete: "cascade" }),
  dayIndex: integer("day_index").notNull(),
  title: text("title").notNull(),
  focus: text("focus").notNull(),
});

export const dayExercises = pgTable("day_exercises", {
  id: id(),
  dayId: text("day_id").notNull().references(() => programmeDays.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  position: integer("position").notNull(),
  sets: integer("sets").notNull(),
  reps: integer("reps").notNull(),
  weightKg: real("weight_kg"),
  restSec: integer("rest_sec").notNull(),
  notes: text("notes"),
}, (t) => [index("day_exercises_day_idx").on(t.dayId)]);

export const assignments = pgTable("assignments", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  programmeId: text("programme_id").notNull().references(() => programmes.id),
  startDate: date("start_date").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const scheduledSessions = pgTable("scheduled_sessions", {
  id: id(),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id, { onDelete: "cascade" }),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  dayId: text("day_id").notNull().references(() => programmeDays.id),
  weekNo: integer("week_no").notNull(),
  date: date("date").notNull(),
  status: text("status").notNull().default("planned"), // planned | done | missed
}, (t) => [index("sessions_client_date_idx").on(t.clientId, t.date)]);

export const workoutLogs = pgTable("workout_logs", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  scheduledSessionId: text("scheduled_session_id").references(() => scheduledSessions.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull(),
  durationMin: integer("duration_min").notNull(),
  volumeKg: real("volume_kg").notNull().default(0),
  setsCount: integer("sets_count").notNull().default(0),
  feeling: integer("feeling"),
}, (t) => [index("workouts_client_idx").on(t.clientId, t.completedAt)]);

export const setLogs = pgTable("set_logs", {
  id: id(),
  workoutLogId: text("workout_log_id").notNull().references(() => workoutLogs.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  setNo: integer("set_no").notNull(),
  reps: integer("reps").notNull(),
  weightKg: real("weight_kg"),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const personalRecords = pgTable("personal_records", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  weightKg: real("weight_kg").notNull(),
  reps: integer("reps").notNull(),
  e1rm: real("e1rm").notNull(),
  previousWeightKg: real("previous_weight_kg"),
  workoutLogId: text("workout_log_id").references(() => workoutLogs.id, { onDelete: "cascade" }),
  achievedAt: timestamp("achieved_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bodyMetrics = pgTable("body_metrics", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  weightKg: real("weight_kg").notNull(),
});

export const progressPhotos = pgTable("progress_photos", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  label: text("label").notNull(),
  url: text("url").notNull(),
});

export const foods = pgTable("foods", {
  id: id(),
  name: text("name").notNull(),
  serving: text("serving").notNull(),
  kcal: integer("kcal").notNull(),
  proteinG: real("protein_g").notNull(),
  carbsG: real("carbs_g").notNull(),
  fatG: real("fat_g").notNull(),
});

export const mealLogs = pgTable("meal_logs", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  meal: text("meal").notNull(), // breakfast | lunch | snack | dinner
  foodId: text("food_id").references(() => foods.id),
  name: text("name").notNull(),
  servings: real("servings").notNull().default(1),
  kcal: integer("kcal").notNull(),
  proteinG: real("protein_g").notNull(),
  carbsG: real("carbs_g").notNull(),
  fatG: real("fat_g").notNull(),
  createdAt: createdAt(),
});

export const checkins = pgTable("checkins", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  weekNo: integer("week_no").notNull(),
  dueDate: date("due_date").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  weightKg: real("weight_kg"),
  energy: integer("energy"),
  sleep: text("sleep"),
  soreness: text("soreness"),
  notes: text("notes"),
  photos: jsonb("photos").$type<string[]>().default([]),
  coachReply: text("coach_reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
});

export const threads = pgTable("threads", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  coachId: text("coach_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("thread_pair_uq").on(t.clientId, t.coachId)]);

export const formChecks = pgTable("form_checks", {
  id: id(),
  clientId: text("client_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id),
  videoUrl: text("video_url"),
  question: text("question").notNull(),
  status: text("status").notNull().default("submitted"), // submitted | in_review | feedback_ready
  coachFeedback: text("coach_feedback"),
  notes: jsonb("notes").$type<{ at: string; text: string }[]>().default([]),
  createdAt: createdAt(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
});

export const messages = pgTable("messages", {
  id: id(),
  threadId: text("thread_id").notNull().references(() => threads.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  text: text("text"),
  mediaUrl: text("media_url"),
  mediaType: text("media_type"), // image | video
  formCheckId: text("form_check_id").references(() => formChecks.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, (t) => [index("messages_thread_idx").on(t.threadId, t.createdAt)]);

export const plans = pgTable("plans", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  priceMonthly: integer("price_monthly").notNull(), // cents
  priceYearly: integer("price_yearly").notNull(), // cents per month when billed yearly
  features: jsonb("features").$type<string[]>().notNull(),
  sort: integer("sort").notNull(),
});

/** Small key/value table, used to know which version of the sample data is loaded. */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
