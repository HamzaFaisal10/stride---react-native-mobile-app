import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Button, Card, Chip, ErrorState, Loading, Screen, TopBar, Txt } from "@/components/ui";
import { Demo } from "@/components/Demo";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { pickMedia, uploadMedia, type Picked } from "@/lib/upload";
import { C, F } from "@/lib/theme";

type FC = { id: string; exercise: string; videoUrl: string | null; question: string; status: string; step: number; coachFeedback: string | null; createdAt: string };
type Data = { formChecks: FC[]; exercises: { id: string; name: string }[] };
const STATUS: Record<string, [string, "grey" | "sky" | "teal"]> = { submitted: ["Submitted", "grey"], in_review: ["In review", "sky"], feedback_ready: ["Feedback ready", "teal"] };

export default function FormChecks() {
  const { data, error, loading, reload } = useApi<Data>("/api/form-checks");
  const [exId, setExId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [video, setVideo] = useState<Picked | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const choose = async () => {
    setErr(null);
    try { const p = await pickMedia("video"); if (p) setVideo(p); } catch (e) { setErr(e instanceof Error ? e.message : "Could not open your videos."); }
  };
  const submit = async () => {
    if (!video || !exId) return;
    setErr(null); setBusy(true);
    try {
      const url = await uploadMedia(video);
      await api("/api/form-checks", { body: { exerciseId: exId, question: q, videoUrl: url } });
      setVideo(null); setQ(""); setExId(null); setPicking(false); reload();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not send your form check."); }
    finally { setBusy(false); }
  };
  const ex = data.exercises.find((e) => e.id === exId);

  return (
    <Screen>
      <TopBar title="Form checks" />
      <Card style={{ gap: 12 }}>
        <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>New form check</Txt>
        <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>Exercise</Txt>
        <Pressable accessibilityRole="button" onPress={() => setPicking(!picking)} style={{ height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 14, flexDirection: "row", alignItems: "center" }}>
          <Txt style={{ flex: 1, fontFamily: F.bold, color: ex ? C.ink : C.placeholder }}>{ex?.name ?? "Choose an exercise from your programme"}</Txt>
          <Icon name={picking ? "close" : "right"} size={18} color={C.muted} />
        </Pressable>
        {picking ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {data.exercises.map((e) => (
              <Pressable key={e.id} accessibilityRole="button" onPress={() => { setExId(e.id); setPicking(false); }}
                style={{ paddingHorizontal: 12, height: 40, borderRadius: 20, justifyContent: "center", backgroundColor: e.id === exId ? C.ink : C.cloud }}>
                <Txt style={{ fontFamily: F.bold, fontSize: 13, color: e.id === exId ? C.white : C.ink }}>{e.name}</Txt>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Pressable accessibilityRole="button" onPress={choose} style={{ height: 92, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: video ? C.teal : "#C3C8D0", backgroundColor: C.cloud, alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon name={video ? "check" : "video"} color={video ? C.tealDark : C.muted} />
          <Txt style={{ fontFamily: F.extrabold, fontSize: 14, color: video ? C.tealDark : C.muted }}>{video ? `Video ready${video.durationSec ? ` · ${video.durationSec} s` : ""} · tap to change` : "Add a video · up to 60 s"}</Txt>
        </Pressable>
        <TextInput value={q} onChangeText={setQ} multiline placeholder="What should your coach look at? e.g. Is my lower back arching at the top?" placeholderTextColor={C.placeholder} accessibilityLabel="Your question"
          style={{ minHeight: 76, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, padding: 12, fontFamily: F.medium, fontSize: 15, textAlignVertical: "top", color: C.ink }} />
        {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
        <Button title={busy ? "Uploading…" : "Send to coach"} kind="dark" onPress={submit} loading={busy} disabled={!video || !exId || !q.trim()} />
      </Card>
      <Txt style={{ fontFamily: F.extrabold, fontSize: 16, marginTop: 4 }}>Your submissions</Txt>
      {data.formChecks.length === 0 ? <Txt style={{ color: C.muted }}>Nothing sent yet.</Txt> : null}
      {data.formChecks.map((f) => (
        <Card key={f.id} style={{ gap: 10, padding: 14 }}>
          <Pressable accessibilityRole="button" onPress={() => setOpen(open === f.id ? null : f.id)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Icon name="play" size={18} color={C.ember} /></View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontFamily: F.extrabold }}>{f.exercise}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted }}>{new Date(f.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short" })}</Txt>
            </View>
            <Chip text={STATUS[f.status]?.[0] ?? "Submitted"} kind={STATUS[f.status]?.[1] ?? "grey"} />
          </Pressable>
          {f.step < 2 ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {["Sent", "In review", "Feedback"].map((t, i) => (
                <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: i < 2 ? 1 : 0 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i <= f.step ? C.ember : C.line }} />
                  <Txt style={{ fontSize: 11, fontFamily: F.extrabold, color: i <= f.step ? C.ink : C.muted }}>{t}</Txt>
                  {i < 2 ? <View style={{ flex: 1, height: 2, backgroundColor: C.line }} /> : null}
                </View>
              ))}
            </View>
          ) : null}
          {open === f.id && f.videoUrl ? <Demo url={f.videoUrl} height={200} controls /> : null}
          {open === f.id ? <Txt style={{ fontSize: 14, color: C.muted }}>“{f.question}”</Txt> : null}
          {f.coachFeedback ? <View style={{ backgroundColor: C.cloud, borderRadius: 12, padding: 10 }}><Txt style={{ fontSize: 14, lineHeight: 20 }}><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Coach: </Txt>{f.coachFeedback}</Txt></View> : null}
        </Card>
      ))}
    </Screen>
  );
}
