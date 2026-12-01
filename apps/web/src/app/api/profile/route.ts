import { body, requireUser, route } from "@/server/http";
import { updateProfile } from "@/server/client2";

export const PATCH = route(async (req) => updateProfile((await requireUser(req)).id, await body(req)));
