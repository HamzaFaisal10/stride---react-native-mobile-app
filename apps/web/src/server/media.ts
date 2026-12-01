import { issueSignedToken, presignUrl } from "@vercel/blob";

/**
 * Uploads live in a private Blob store. Before sending a stored URL to a signed-in user,
 * turn it into a short-lived signed link. Demo media under /media is public and passes through.
 */
let cached: { token: Awaited<ReturnType<typeof issueSignedToken>>; until: number } | null = null;

async function readToken() {
  if (cached && cached.until - Date.now() > 10 * 60 * 1000) return cached.token;
  const until = Date.now() + 2 * 60 * 60 * 1000;
  const token = await issueSignedToken({ pathname: "*", operations: ["get"], validUntil: until });
  cached = { token, until };
  return token;
}

export async function signMedia(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("/") || !url.includes("blob.vercel-storage.com")) return url;
  if (!blobConfigured()) return null;
  try {
    const pathname = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
    const { presignedUrl } = await presignUrl(await readToken(), { operation: "get", pathname, access: "private" });
    return presignedUrl;
  } catch (e) {
    console.error("Could not sign media URL", e);
    return null;
  }
}

export async function signAll<T extends Record<string, unknown>>(rows: T[], key: keyof T): Promise<T[]> {
  return Promise.all(rows.map(async (r) => ({ ...r, [key]: await signMedia(r[key] as string | null) })));
}

/** Works with either a read-write token or the store ID + OIDC that a newly connected store provides. */
export function blobConfigured() {
  return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}
