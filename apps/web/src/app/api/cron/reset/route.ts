import { db } from "@/db";
import { seedDatabase } from "@/db/seed";

export const maxDuration = 60;

/** Nightly reset so every visitor sees the same clean data. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const t = Date.now();
  await seedDatabase(db);
  return Response.json({ ok: true, ms: Date.now() - t });
}
