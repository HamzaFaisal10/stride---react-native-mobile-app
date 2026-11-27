import { NextResponse, type NextRequest } from "next/server";

/** CORS for the Expo dev server and native app calling /api. Production web app is same-origin. */
export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin") ?? "";
  const allowed = (process.env.TRUSTED_ORIGINS ?? "").split(",").filter(Boolean);
  const ok = origin && allowed.includes(origin);
  const headers: Record<string, string> = ok
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-local-date",
        "Access-Control-Expose-Headers": "set-auth-token",
        Vary: "Origin",
      }
    : {};
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/:path*" };
