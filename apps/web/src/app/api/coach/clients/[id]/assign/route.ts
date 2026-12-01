import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const POST = route(async (req, ctx: Ctx) => {
  const u = await coach(req);
  const { programmeId } = await body<{ programmeId: string }>(req);
  return c.assignToClient(u.id, (await ctx.params).id, programmeId, localToday(req));
});
