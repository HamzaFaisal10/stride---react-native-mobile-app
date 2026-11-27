import { body, requireUser, route } from "@/server/http";
import { rateWorkout } from "@/server/client";

export const POST = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  const { feeling } = await body<{ feeling: number }>(req);
  return rateWorkout(u.id, (await ctx.params).id, feeling);
});
