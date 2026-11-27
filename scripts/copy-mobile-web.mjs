// Copies the Expo web export into the Next.js public folder so one Vercel project serves both at /app.
import { cpSync, rmSync, existsSync } from "node:fs";
const from = "apps/mobile/dist";
const to = "apps/web/public/app";
if (!existsSync(from)) throw new Error("Expo web export not found at " + from);
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log("Copied Expo web build to", to);
