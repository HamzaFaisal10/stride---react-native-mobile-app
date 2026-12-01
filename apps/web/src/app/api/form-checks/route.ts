import { body, requireUser, route } from "@/server/http";
import { createFormCheck, getFormChecks } from "@/server/client2";

export const GET = route(async (req) => getFormChecks((await requireUser(req)).id));
export const POST = route(async (req) => createFormCheck((await requireUser(req)).id, await body(req)));
