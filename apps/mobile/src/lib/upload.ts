import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { uploadPresigned } from "@vercel/blob/client";
import { api, API_URL, authHeader } from "./api";

export type Picked = { uri: string; kind: "video" | "image"; mime: string; ext: string; durationSec: number | null };

export async function pickMedia(kind: "video" | "image"): Promise<Picked | null> {
  if (Platform.OS !== "web") {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) throw new Error("Allow photo library access to choose a file.");
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: kind === "video" ? ["videos"] : ["images"],
    quality: 0.7,
    videoMaxDuration: 60,
    allowsEditing: kind === "video",
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  const mime = a.mimeType ?? (kind === "video" ? "video/mp4" : "image/jpeg");
  const ext = (a.fileName?.split(".").pop() ?? mime.split("/")[1] ?? (kind === "video" ? "mp4" : "jpg")).toLowerCase().replace("quicktime", "mov").replace("jpeg", "jpg");
  const durationSec = a.duration ? Math.round(a.duration / 1000) : null;
  if (kind === "video" && durationSec && durationSec > 65) throw new Error("Keep the video under 60 seconds. Trim it and try again.");
  return { uri: a.uri, kind, mime, ext, durationSec };
}

/** Uploads straight to Vercel Blob using a short-lived token from the API. */
export async function uploadMedia(p: Picked): Promise<string> {
  const me = await api<{ user: { id: string } }>("/api/me");
  const pathname = `uploads/${me.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${p.ext}`;
  const file = await (await fetch(p.uri)).blob();
  try {
    const res = await uploadPresigned(pathname, file, {
      access: "private", contentType: p.mime,
      handleUploadUrl: `${API_URL || (typeof location !== "undefined" ? location.origin : "")}/api/upload`,
      headers: authHeader(),
    });
    return res.url;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    throw new Error(msg.includes("not set up") ? "Uploads are not set up yet." : "Upload failed. Check your connection and try again.");
  }
}
