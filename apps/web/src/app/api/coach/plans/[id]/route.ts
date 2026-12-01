import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const PATCH = route(async (req, ctx: Ctx) => { await coach(req); return c.updatePlan((await ctx.params).id, await body(req)); });
