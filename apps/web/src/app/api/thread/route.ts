import { body, requireUser, route } from "@/server/http";
import { clientSend, getClientThread } from "@/server/client2";

export const GET = route(async (req) => getClientThread((await requireUser(req)).id));
export const POST = route(async (req) => clientSend((await requireUser(req)).id, await body(req)));
