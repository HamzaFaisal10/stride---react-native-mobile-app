import type { OnboardingAnswers } from "@stride/shared";
import { body, HttpError, localToday, requireUser, route } from "@/server/http";
import { completeOnboarding } from "@/server/client";

const GOALS = ["strength", "fat_loss", "general", "running"];
const EXP = ["beginner", "intermediate", "advanced"];
const EQ = ["gym", "home", "dumbbells"];

export const POST = route(async (req) => {
  const u = await requireUser(req);
  const a = await body<OnboardingAnswers & { weightKg?: number }>(req);
  if (!GOALS.includes(a.goal) || !EXP.includes(a.experience) || !EQ.includes(a.equipment)) throw new HttpError(400, "Please answer every question.");
  return completeOnboarding(u.id, a, localToday(req));
});
