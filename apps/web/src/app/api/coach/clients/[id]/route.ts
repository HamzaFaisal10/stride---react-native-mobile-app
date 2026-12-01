import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const GET = route(async (req, ctx: Ctx) => c.clientDetail((await coach(req)).id, (await ctx.params).id, localToday(req)));
