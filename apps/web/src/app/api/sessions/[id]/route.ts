import { localToday, requireUser, route } from "@/server/http";
import { getSession } from "@/server/client";

export const GET = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  return getSession(u.id, (await ctx.params).id, localToday(req));
});
