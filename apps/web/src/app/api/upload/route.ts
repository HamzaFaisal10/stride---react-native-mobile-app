import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { HttpError, requireUser } from "@/server/http";
import { blobConfigured } from "@/server/media";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "video/mp4", "video/quicktime", "video/webm"];

/** Presigned client uploads into the private Blob store. Each user can only write under uploads/<their id>/. */
export async function POST(req: Request) {
  try {
    const u = await requireUser(req);
    if (!blobConfigured()) throw new HttpError(503, "Uploads are not set up yet.");
    const body = (await req.json()) as HandleUploadPresignedBody;
    const result = await handleUploadPresigned({
      body, request: req,
      getSignedToken: async (pathname) => {
        if (!pathname.startsWith(`uploads/${u.id}/`)) throw new HttpError(403, "You can only upload your own files.");
        const isVideo = /\.(mp4|mov|webm)$/i.test(pathname);
        const token = await issueSignedToken({
          pathname, operations: ["put"], validUntil: Date.now() + 10 * 60 * 1000,
          allowedContentTypes: TYPES, maximumSizeInBytes: isVideo ? 60 * 1024 * 1024 : 8 * 1024 * 1024,
        });
        return { token, urlOptions: { allowedContentTypes: TYPES, maximumSizeInBytes: isVideo ? 60 * 1024 * 1024 : 8 * 1024 * 1024 } };
      },
    });
    return Response.json(result);
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Could not start the upload. Please try again." }, { status: 500 });
  }
}
