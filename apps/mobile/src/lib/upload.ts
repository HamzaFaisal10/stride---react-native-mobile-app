import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { put } from "@vercel/blob/client";
import { api } from "./api";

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
  const { token, pathname } = await api<{ token: string; pathname: string }>("/api/upload-token", { body: { kind: p.kind, ext: p.ext } });
  const file = await (await fetch(p.uri)).blob();
  const res = await put(pathname, file, { access: "private", token, contentType: p.mime, multipart: file.size > 8 * 1024 * 1024 });
  return res.url;
}
