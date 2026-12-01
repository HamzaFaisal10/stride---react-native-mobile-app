import { localToday, requireUser, route } from "@/server/http";
import { getNutrition } from "@/server/client2";

export const GET = route(async (req) => {
  const u = await requireUser(req);
  const d = new URL(req.url).searchParams.get("date");
  return getNutrition(u.id, d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : localToday(req));
});
