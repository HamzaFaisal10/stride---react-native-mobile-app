import { localToday, requireUser, route } from "@/server/http";
import { getCheckins } from "@/server/client2";

export const GET = route(async (req) => getCheckins((await requireUser(req)).id, localToday(req)));
