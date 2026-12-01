import { requireUser, route } from "@/server/http";
import { unreadCount } from "@/server/client2";

export const GET = route(async (req) => ({ unread: await unreadCount((await requireUser(req)).id) }));
