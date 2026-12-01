import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, Chip, ErrorState, Loading, Txt, initials } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api, mediaUrl } from "@/lib/api";
import { pickMedia, uploadMedia } from "@/lib/upload";
import { C, F } from "@/lib/theme";

type Msg = { id: string; mine: boolean; text: string | null; mediaUrl: string | null; mediaType: string | null; createdAt: string; formCheck: { id: string; status: string; name: string } | null };
type Thread = { threadId: string; coach: { id: string; name: string }; checkinDue: boolean; messages: Msg[] };
const FC: Record<string, [string, "grey" | "sky" | "teal"]> = { submitted: ["Submitted", "grey"], in_review: ["In review", "sky"], feedback_ready: ["Feedback ready", "teal"] };

function dayLabel(iso: string) {
  const d = new Date(iso), t = new Date();
  const y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return "TODAY";
  if (d.toDateString() === y.toDateString()) return "YESTERDAY";
  return d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }).toUpperCase();
}

export default function CoachTab() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Thread | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);

  const load = useCallback(async () => {
    try { setData(await api<Thread>("/api/thread")); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load messages."); }
  }, []);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]));
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 50); }, [data?.messages.length]);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try { await api("/api/thread", { body: { text } }); setText(""); await load(); } catch (e) { setErr(e instanceof Error ? e.message : "Could not send."); } finally { setSending(false); }
  };
  const attach = async () => {
    try {
      const p = await pickMedia("image"); if (!p) return;
      setSending(true);
      const url = await uploadMedia(p);
      await api("/api/thread", { body: { mediaUrl: url, mediaType: "image" } }); await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not send the photo."); } finally { setSending(false); }
  };

  if (!data && err) return <ErrorState message={err} onRetry={load} />;
  if (!data) return <Loading />;
  let lastDay = "";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.cloud }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ paddingTop: insets.top + 10, paddingBottom: 12, paddingHorizontal: 20, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
          <Avatar initials={initials(data.coach.name)} size={46} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>Coach {data.coach.name}</Txt>
            <Txt style={{ fontSize: 13, color: C.muted }}>Usually replies within 2 hours</Txt>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <Pressable accessibilityRole="button" onPress={() => router.push("/check-in")} style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: data.checkinDue ? C.emberSoft : C.white, borderWidth: data.checkinDue ? 0 : 1.5, borderColor: C.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Icon name="calendar" size={18} color={data.checkinDue ? C.emberText : C.ink} />
          <Txt style={{ fontFamily: F.extrabold, fontSize: 13, color: data.checkinDue ? C.emberText : C.ink }}>{data.checkinDue ? "Check-in due" : "Check-ins"}</Txt>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/form-checks")} style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Icon name="video" size={18} /><Txt style={{ fontFamily: F.extrabold, fontSize: 13 }}>Form checks</Txt>
        </Pressable>
      </View>
      <ScrollView ref={scroll as never} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, gap: 10, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        {data.messages.map((m) => {
          const day = dayLabel(m.createdAt);
          const showDay = day !== lastDay; lastDay = day;
          const time = new Date(m.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
          return (
            <View key={m.id} style={{ gap: 10 }}>
              {showDay ? <Txt style={{ alignSelf: "center", fontSize: 12, fontFamily: F.extrabold, color: C.muted, letterSpacing: 1, marginTop: 6 }}>{day}</Txt> : null}
              <View style={{ alignSelf: m.mine ? "flex-end" : "flex-start", maxWidth: "82%", alignItems: m.mine ? "flex-end" : "flex-start", gap: 4 }}>
                {m.formCheck ? (
                  <Pressable accessibilityRole="button" onPress={() => router.push("/form-checks")} style={{ width: 240, backgroundColor: C.ink, borderRadius: 20, borderBottomRightRadius: m.mine ? 6 : 20, overflow: "hidden" }}>
                    <View style={{ height: 100, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" }}>
                      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.ember, alignItems: "center", justifyContent: "center" }}><Icon name="play" size={20} color={C.ink} /></View>
                    </View>
                    <View style={{ padding: 12, gap: 6 }}>
                      <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 14 }}>Form check · {m.formCheck.name}</Txt>
                      <Chip text={FC[m.formCheck.status]?.[0] ?? "Submitted"} kind={FC[m.formCheck.status]?.[1] ?? "grey"} />
                    </View>
                  </Pressable>
                ) : m.mediaUrl && m.mediaType === "image" ? (
                  <Image source={{ uri: mediaUrl(m.mediaUrl) }} style={{ width: 220, height: 220, borderRadius: 18, backgroundColor: C.line }} accessibilityLabel="Photo" />
                ) : (
                  <View style={{ backgroundColor: m.mine ? C.ink : C.white, borderRadius: 20, borderBottomRightRadius: m.mine ? 6 : 20, borderBottomLeftRadius: m.mine ? 20 : 6, paddingVertical: 11, paddingHorizontal: 14 }}>
                    <Txt style={{ color: m.mine ? C.white : C.ink, fontSize: 15, lineHeight: 21 }}>{m.text}</Txt>
                  </View>
                )}
                <Txt style={{ fontSize: 11, color: C.muted, fontFamily: F.bold }}>{time}</Txt>
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.cloud, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Attach a photo" onPress={attach} disabled={sending}
          style={{ width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center" }}>
          <Icon name="camera" size={20} />
        </Pressable>
        <TextInput value={text} onChangeText={setText} placeholder={`Message Coach ${data.coach.name.split(" ")[0]}`} placeholderTextColor={C.placeholder} accessibilityLabel="Message"
          onSubmitEditing={send} returnKeyType="send" multiline={Platform.OS !== "web"}
          style={[{ flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10, fontFamily: F.medium, fontSize: 15, backgroundColor: C.white, color: C.ink }, Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null]} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={sending || !text.trim()}
          style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.ember, alignItems: "center", justifyContent: "center", opacity: !text.trim() && !sending ? 0.5 : 1 }}>
          {sending ? <ActivityIndicator color={C.ink} /> : <Icon name="send" size={20} />}
        </Pressable>
      </View>
      {err ? <Txt style={{ color: C.redDark, textAlign: "center", paddingBottom: 6, fontFamily: F.semibold }}>{err}</Txt> : null}
    </KeyboardAvoidingView>
  );
}
