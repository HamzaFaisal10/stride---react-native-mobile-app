import { body, localToday, requireUser, route } from "@/server/http";
import { addMeals } from "@/server/client2";

export const POST = route(async (req) => {
  const u = await requireUser(req);
  const b = await body<Parameters<typeof addMeals>[1]>(req);
  return addMeals(u.id, { ...b, date: b.date || localToday(req) });
});
