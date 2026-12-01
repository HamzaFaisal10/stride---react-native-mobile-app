import { requireUser, route } from "@/server/http";
import { deleteMeal } from "@/server/client2";

export const DELETE = route(async (req, ctx: { params: Promise<{ id: string }> }) => deleteMeal((await requireUser(req)).id, (await ctx.params).id));
