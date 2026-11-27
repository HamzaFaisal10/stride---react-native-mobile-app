import { addDays, toISODate } from "@stride/shared";
import { auth } from "@/lib/auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export type SessionUser = { id: string; name: string; email: string; role: string; plan: string; coachId: string | null; image?: string | null };

export async function requireUser(req: Request, role?: "client" | "coach"): Promise<SessionUser> {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) throw new HttpError(401, "Please sign in again.");
  const u = session.user as unknown as SessionUser;
  if (role === "coach" && u.role !== "coach" && u.role !== "owner") throw new HttpError(403, "Coach access only.");
  return u;
}

/** The viewer's local calendar date, sent by the app, clamped to one day either side of UTC. */
export function localToday(req: Request): string {
  const utc = toISODate(new Date());
  const h = req.headers.get("x-local-date") ?? new URL(req.url).searchParams.get("today");
  if (h && /^\d{4}-\d{2}-\d{2}$/.test(h) && (h === utc || h === addDays(utc, 1) || h === addDays(utc, -1))) return h;
  return utc;
}

export function route<C>(fn: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      const data = await fn(req, ctx);
      return Response.json(data ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

export async function body<T>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { throw new HttpError(400, "Invalid request body."); }
}
