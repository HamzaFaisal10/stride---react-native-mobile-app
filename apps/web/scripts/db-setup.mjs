// Runs during the Vercel build: creates/updates tables and seeds the database the first time.
import { execSync } from "node:child_process";
if (!process.env.DATABASE_URL) {
  console.log("DATABASE_URL is not set, skipping database setup.");
  process.exit(0);
}
execSync("npx drizzle-kit push --force", { stdio: "inherit" });
execSync("npx tsx scripts/seed.ts --if-outdated", { stdio: "inherit" });
