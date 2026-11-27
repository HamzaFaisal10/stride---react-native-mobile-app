import { body, localToday, requireUser, route } from "@/server/http";
import { moveSession } from "@/server/client";

export const POST = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  const { date } = await body<{ date: string }>(req);
  return moveSession(u.id, (await ctx.params).id, date, localToday(req));
});
