import { body, requireUser, route } from "@/server/http";
import { logWorkout, type WorkoutInput } from "@/server/client";

export const POST = route(async (req) => logWorkout((await requireUser(req)).id, await body<WorkoutInput>(req)));
