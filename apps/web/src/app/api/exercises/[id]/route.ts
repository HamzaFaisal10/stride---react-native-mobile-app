import { requireUser, route } from "@/server/http";
import { getExercise } from "@/server/client";

export const GET = route(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireUser(req);
  return getExercise((await ctx.params).id);
});
