import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import { body, HttpError, requireUser, route } from "@/server/http";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "video/mp4", "video/quicktime", "video/webm"];

/** Short-lived token so the app uploads photos and videos straight to Vercel Blob. */
export const POST = route(async (req) => {
  const u = await requireUser(req);
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(503, "Uploads are not set up yet.");
  const { kind, ext } = await body<{ kind: "video" | "image"; ext: string }>(req);
  const safeExt = /^[a-z0-9]{2,5}$/.test(ext ?? "") ? ext : kind === "video" ? "mp4" : "jpg";
  const pathname = `uploads/${u.id}/${Date.now()}.${safeExt}`;
  const token = await generateClientTokenFromReadWriteToken({
    pathname,
    allowedContentTypes: TYPES,
    maximumSizeInBytes: kind === "video" ? 60 * 1024 * 1024 : 8 * 1024 * 1024,
    validUntil: Date.now() + 10 * 60 * 1000,
    addRandomSuffix: true,
  });
  return { token, pathname };
});
