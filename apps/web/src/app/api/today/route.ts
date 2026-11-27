import { localToday, requireUser, route } from "@/server/http";
import { getToday } from "@/server/client";

export const GET = route(async (req) => getToday((await requireUser(req)).id, localToday(req)));
