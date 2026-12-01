import { body, localToday, requireUser, route } from "@/server/http";
import { submitCheckin } from "@/server/client2";

export const POST = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  return submitCheckin(u.id, (await ctx.params).id, await body(req), localToday(req));
});
