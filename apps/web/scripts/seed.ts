import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { SEED_VERSION, seedDatabase } from "../src/db/seed";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL not set, skipping seed");
    return;
  }
  if (process.argv.includes("--if-outdated")) {
    const r = await db.execute(sql`select value from app_meta where key = 'seed_version'`);
    const current = (r.rows[0] as { value?: string } | undefined)?.value;
    if (current === SEED_VERSION) {
      console.log(`Sample data is up to date (version ${current}), skipping seed`);
      process.exit(0);
    }
  }
  const t = Date.now();
  await seedDatabase(db);
  console.log(`Seeded in ${Date.now() - t} ms`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
