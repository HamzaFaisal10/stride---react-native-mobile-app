import { useEffect, useState } from "react";
import { Image, Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Display, ErrorState, Eyebrow, Field, Loading, Screen, TopBar, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { pickMedia, uploadMedia } from "@/lib/upload";
import { C, F } from "@/lib/theme";

type Checkins = {
  current: { id: string; weekNo: number; dueLabel: string; overdue: boolean } | null;
  lastWeightKg: number | null;
  history: { id: string; weekNo: number; submittedAt: string; weightKg: number; energy: number; sleep: string; soreness: string; notes: string | null; coachReply: string | null }[];
};

function Choice<T extends string | number>({ options, value, onChange }: { options: T[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {options.map((o) => (
        <Pressable key={String(o)} accessibilityRole="radio" accessibilityState={{ selected: value === o }} onPress={() => onChange(o)}
          style={{ flex: 1, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: value === o ? C.ink : C.white, borderWidth: 1.5, borderColor: value === o ? C.ink : C.line }}>
          <Txt style={{ fontFamily: F.extrabold, fontSize: 14, color: value === o ? C.white : C.ink }}>{String(o)}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export default function CheckIn() {
  const { data, error, loading, reload } = useApi<Checkins>("/api/checkins");
  const [w, setW] = useState("");
  const [energy, setEnergy] = useState<number | null>(null);
  const [sleep, setSleep] = useState<string | null>(null);
  const [sore, setSore] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null]);
  const [previews, setPreviews] = useState<(string | null)[]>([null, null, null]);
  const [uploading, setUploading] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (data?.lastWeightKg && !w) setW(String(data.lastWeightKg)); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const cur = data.current;

  const addPhoto = async (i: number) => {
    setErr(null);
    try {
      const p = await pickMedia("image"); if (!p) return;
      setUploading(i);
      const url = await uploadMedia(p);
      setPhotos((ph) => ph.map((x, j) => (j === i ? url : x)));
      setPreviews((ph) => ph.map((x, j) => (j === i ? p.uri : x)));
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not upload the photo."); }
    finally { setUploading(null); }
  };

  const submit = async () => {
    if (!cur) return;
    setErr(null); setBusy(true);
    try {
      await api(`/api/checkins/${cur.id}`, { body: { weightKg: parseFloat(w.replace(",", ".")), energy, sleep, soreness: sore, notes, photos: photos.filter(Boolean) } });
      router.replace("/coach");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not send your check-in."); setBusy(false); }
  };

  return (
    <Screen>
      <TopBar title="Weekly check-in" />
      {cur ? (
        <>
          <View>
            <Display style={{ fontSize: 24 }}>Week {cur.weekNo} check-in</Display>
            <Txt style={{ color: cur.overdue ? C.redDark : C.muted, fontFamily: F.semibold, marginTop: 6 }}>{cur.overdue ? "Overdue · " : "Due "}{cur.dueLabel} · goes to your coach</Txt>
          </View>
          <Card><Field label="Body weight this morning (kg)" value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder="e.g. 72.4" /></Card>
          <Card style={{ gap: 10 }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Energy this week</Txt>
            <Choice options={[1, 2, 3, 4, 5]} value={energy} onChange={setEnergy} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>Drained</Txt><Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>Great</Txt></View>
          </Card>
          <Card style={{ gap: 10 }}><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Average sleep</Txt><Choice options={["Under 6 h", "6–7 h", "7–8 h", "8 h +"]} value={sleep} onChange={setSleep} /></Card>
          <Card style={{ gap: 10 }}><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Muscle soreness</Txt><Choice options={["Low", "Medium", "High"]} value={sore} onChange={setSore} /></Card>
          <Card style={{ gap: 10 }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Anything your coach should know?</Txt>
            <TextInput value={notes} onChangeText={setNotes} multiline placeholder="Sleep, stress, niggles, wins…" placeholderTextColor={C.placeholder} accessibilityLabel="Notes"
              style={{ minHeight: 96, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, padding: 12, fontFamily: F.medium, fontSize: 15, textAlignVertical: "top", color: C.ink }} />
          </Card>
          <Card style={{ gap: 10 }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Progress photos <Txt style={{ color: C.muted, fontFamily: F.semibold, fontSize: 14 }}>· optional</Txt></Txt>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["Front", "Side", "Back"].map((l, i) => (
                <Pressable key={l} accessibilityRole="button" accessibilityLabel={`Add ${l.toLowerCase()} photo`} onPress={() => addPhoto(i)}
                  style={{ flex: 1, height: 110, borderRadius: 16, borderWidth: photos[i] ? 0 : 2, borderStyle: "dashed", borderColor: "#C3C8D0", alignItems: "center", justifyContent: "center", gap: 6, overflow: "hidden" }}>
                  {photos[i] && previews[i] ? <Image source={{ uri: previews[i]! }} style={{ width: "100%", height: "100%" }} /> : <>
                    <Icon name="camera" color={C.muted} /><Txt style={{ fontFamily: F.extrabold, fontSize: 13, color: C.muted }}>{uploading === i ? "Uploading…" : l}</Txt>
                  </>}
                </Pressable>
              ))}
            </View>
          </Card>
          {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
          <Button title="Send to coach" icon="send" onPress={submit} loading={busy} disabled={!w || !energy || uploading !== null} />
        </>
      ) : (
        <Card style={{ gap: 6 }}>
          <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>All caught up</Txt>
          <Txt style={{ color: C.muted }}>Your next check-in opens at the start of next week.</Txt>
        </Card>
      )}
      {data.history.length ? <Eyebrow style={{ color: C.muted, marginTop: 6 }}>PREVIOUS CHECK-INS</Eyebrow> : null}
      {data.history.map((h) => (
        <Card key={h.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Txt style={{ fontFamily: F.extrabold }}>Week {h.weekNo}</Txt>
            <Txt style={{ color: C.muted, fontFamily: F.bold, fontSize: 13 }}>{h.weightKg} kg · energy {h.energy}/5</Txt>
          </View>
          {h.notes ? <Txt style={{ color: C.muted, fontSize: 14 }}>{h.notes}</Txt> : null}
          {h.coachReply ? <View style={{ backgroundColor: C.cloud, borderRadius: 12, padding: 10, marginTop: 4 }}><Txt style={{ fontSize: 14, lineHeight: 20 }}><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Coach: </Txt>{h.coachReply}</Txt></View>
            : <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.semibold }}>Waiting for your coach's reply</Txt>}
        </Card>
      ))}
    </Screen>
  );
}
