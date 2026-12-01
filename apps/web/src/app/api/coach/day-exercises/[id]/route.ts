import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const PATCH = route(async (req, ctx: Ctx) => { await coach(req); return c.updateDayExercise((await ctx.params).id, await body(req)); });
export const DELETE = route(async (req, ctx: Ctx) => { await coach(req); return c.removeDayExercise((await ctx.params).id); });
