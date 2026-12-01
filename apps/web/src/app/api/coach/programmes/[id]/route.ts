import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const GET = route(async (req, ctx: Ctx) => {
  await coach(req);
  return c.programmeWeek((await ctx.params).id, Number(new URL(req.url).searchParams.get("week")) || 1);
});
export const POST = route(async (req, ctx: Ctx) => {
  await coach(req);
  const { copyWeek } = await body<{ copyWeek: number }>(req);
  return c.copyWeekForward((await ctx.params).id, copyWeek);
});
