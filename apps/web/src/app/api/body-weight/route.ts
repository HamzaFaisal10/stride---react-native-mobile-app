import { body, localToday, requireUser, route } from "@/server/http";
import { addBodyWeight } from "@/server/client";

export const POST = route(async (req) => {
  const u = await requireUser(req);
  const { weightKg } = await body<{ weightKg: number }>(req);
  return addBodyWeight(u.id, Number(weightKg), localToday(req));
});
