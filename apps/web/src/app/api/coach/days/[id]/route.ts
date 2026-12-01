import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const POST = route(async (req, ctx: Ctx) => {
  await coach(req);
  const { exerciseId } = await body<{ exerciseId: string }>(req);
  return c.addDayExercise((await ctx.params).id, exerciseId);
});
export const PATCH = route(async (req, ctx: Ctx) => {
  await coach(req);
  const { title } = await body<{ title: string }>(req);
  return c.renameDay((await ctx.params).id, title);
});
