import { body, requireUser, route } from "@/server/http";
import { getPlans, selectPlan } from "@/server/client2";

export const GET = route(async (req) => getPlans((await requireUser(req)).id));
export const POST = route(async (req) => {
  const u = await requireUser(req);
  const { slug } = await body<{ slug: string }>(req);
  return selectPlan(u.id, slug);
});
