import type { OnboardingAnswers } from "@stride/shared";
import { body, requireUser, route } from "@/server/http";
import { previewRecommendation } from "@/server/client";

export const POST = route(async (req) => {
  await requireUser(req);
  const a = await body<OnboardingAnswers>(req);
  const { programme, reasons } = await previewRecommendation(a);
  return { programme: { id: programme.id, name: programme.name, description: programme.description, weeks: programme.weeks, daysPerWeek: programme.daysPerWeek, sessionLength: programme.sessionLength }, reasons };
});
