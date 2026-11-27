import { route, requireUser } from "@/server/http";
import { getMe } from "@/server/client";

export const GET = route(async (req) => getMe((await requireUser(req)).id));
