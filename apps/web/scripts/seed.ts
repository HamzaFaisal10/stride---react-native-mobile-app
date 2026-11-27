import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { seedDatabase } from "../src/db/seed";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL not set, skipping seed");
    return;
  }
  if (process.argv.includes("--if-empty")) {
    const r = await db.execute(sql`select count(*)::int as n from exercises`);
    if ((r.rows[0] as { n: number }).n > 0) {
      console.log("Database already has data, skipping seed");
      process.exit(0);
    }
  }
  const t = Date.now();
  await seedDatabase(db);
  console.log(`Seeded in ${Date.now() - t} ms`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
