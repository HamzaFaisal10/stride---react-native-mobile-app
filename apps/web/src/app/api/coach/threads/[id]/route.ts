import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const GET = route(async (req, ctx: Ctx) => c.coachThread((await coach(req)).id, (await ctx.params).id));
export const POST = route(async (req, ctx: Ctx) => {
  const u = await coach(req);
  const { text } = await body<{ text: string }>(req);
  return c.coachSend(u.id, (await ctx.params).id, text);
});
