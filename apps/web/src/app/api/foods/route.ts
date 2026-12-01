import { requireUser, route } from "@/server/http";
import { searchFoods } from "@/server/client2";

export const GET = route(async (req) => searchFoods((await requireUser(req)).id, new URL(req.url).searchParams.get("q")));
