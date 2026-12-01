import { del, list } from "@vercel/blob";
import { db } from "@/db";
import { seedDatabase } from "@/db/seed";
import { blobConfigured } from "@/server/media";

export const maxDuration = 60;

/** Nightly reset so every visitor sees the same clean data. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const t = Date.now();
  await seedDatabase(db);
  // Remove yesterday's uploads so the free storage never fills up.
  let removed = 0;
  if (blobConfigured()) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: "uploads/", cursor, limit: 1000 });
      if (page.blobs.length) { await del(page.blobs.map((b) => b.url)); removed += page.blobs.length; }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  return Response.json({ ok: true, ms: Date.now() - t, removedUploads: removed });
}
