import { body, localToday, requireUser, route } from "@/server/http";
import * as c from "@/server/coach";
type Ctx = { params: Promise<{ id: string }> };
const coach = (req: Request) => requireUser(req, "coach");
export const GET = route(async (req) => { await coach(req); return c.coachExercises(); });
export const POST = route(async (req) => c.createExercise((await coach(req)).id, await body(req)));
