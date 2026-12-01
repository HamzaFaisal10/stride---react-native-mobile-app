import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const POST = route(async (req, ctx: Ctx) => c.reviewFormCheck((await coach(req)).id, (await ctx.params).id, await body(req)));
