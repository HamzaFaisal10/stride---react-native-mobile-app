import { localToday, requireUser, route } from "@/server/http";
import { getProgramme } from "@/server/client";

export const GET = route(async (req) => {
  const u = await requireUser(req);
  const week = Number(new URL(req.url).searchParams.get("week")) || undefined;
  return getProgramme(u.id, localToday(req), week);
});
