import { defineConfig } from "drizzle-kit";

// Only Stride's own tables are managed, so `push` never touches anything else in the database.
const TABLES = [
  "user", "session", "account", "verification", "profiles", "exercises", "programmes", "programme_weeks", "programme_days",
  "day_exercises", "assignments", "scheduled_sessions", "workout_logs", "set_logs", "personal_records", "body_metrics",
  "progress_photos", "foods", "meal_logs", "checkins", "threads", "form_checks", "messages", "plans", "app_meta",
];

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL! },
  tablesFilter: TABLES,
});
