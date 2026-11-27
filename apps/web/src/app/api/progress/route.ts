import { localToday, requireUser, route } from "@/server/http";
import { getProgress } from "@/server/client";

export const GET = route(async (req) => getProgress((await requireUser(req)).id, localToday(req)));
