import { requireUser, route } from "@/server/http";
import { listExercises } from "@/server/client";

export const GET = route(async (req) => {
  await requireUser(req);
  const p = new URL(req.url).searchParams;
  return listExercises(p.get("q"), p.get("muscle"));
});
