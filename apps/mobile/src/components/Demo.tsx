import { View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { mediaUrl } from "@/lib/api";

/** Looping, muted movement demo. */
export function Demo({ url, height = 180, radius = 20, controls = false }: { url: string; height?: number; radius?: number; controls?: boolean }) {
  const player = useVideoPlayer(mediaUrl(url), (p) => { p.loop = true; p.muted = true; if (!controls) p.play(); });
  return (
    <View style={{ height, borderRadius: radius, overflow: "hidden", backgroundColor: "#22262E" }}>
      <VideoView player={player} style={{ width: "100%", height: "100%" }} contentFit="contain" nativeControls={controls} />
    </View>
  );
}
