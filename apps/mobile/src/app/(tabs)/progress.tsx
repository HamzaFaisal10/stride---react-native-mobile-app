import { useState } from "react";
import { Modal, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Polyline, Rect } from "react-native-svg";
import { Button, Card, Chip, Display, ErrorState, Field, Loading, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { kg, num } from "@/lib/format";
import { C, F } from "@/lib/theme";

type Progress = {
  volume: { label: string; volumeKg: number }[]; thisWeekKg: number; lastWeekKg: number; changePct: number | null;
  bodyWeight: { points: { date: string; weightKg: number }[]; latestKg: number | null; changeKg: number | null };
  prs: { exerciseId: string; name: string; weightKg: number; reps: number; gainKg: number | null }[];
  calendar: { monthLabel: string; firstWeekday: number; doneCount: number; days: { day: number; status: string }[] };
};

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useApi<Progress>("/api/progress");
  const [logOpen, setLogOpen] = useState(false);
  const [w, setW] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const maxV = Math.max(1, ...data.volume.map((v) => v.volumeKg));
  const pts = data.bodyWeight.points;
  const ws = pts.map((p) => p.weightKg);
  const lo = Math.min(...ws) - 0.3, hi = Math.max(...ws) + 0.3;
  const xy = pts.map((p, i) => [12 + (i * 306) / Math.max(1, pts.length - 1), 12 + ((hi - p.weightKg) / (hi - lo || 1)) * 96]);

  const save = async () => {
    const v = parseFloat(w.replace(",", "."));
    if (!isFinite(v)) return setMsg("Enter your weight in kg.");
    setBusy(true); setMsg(null);
    try { await api("/api/body-weight", { body: { weightKg: v } }); setLogOpen(false); setW(""); reload(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cloud }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <Display style={{ fontSize: 26 }}>Progress</Display>

      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>Training volume, last full week</Txt>
            <Display style={{ fontSize: 26, marginTop: 4 }}>{num(data.lastWeekKg)} kg</Display>
          </View>
          {data.changePct != null ? <Chip text={`${data.changePct >= 0 ? "+" : ""}${data.changePct}% vs week before`} kind={data.changePct >= 0 ? "teal" : "grey"} /> : null}
        </View>
        <Svg width="100%" height={140} viewBox="0 0 330 140" style={{ marginTop: 12 }} accessibilityLabel="Weekly training volume for the last 8 weeks">
          {data.volume.map((v, i) => {
            const h = Math.max(4, (v.volumeKg / maxV) * 120);
            return <Rect key={i} x={12 + i * 40} y={130 - h} width={24} height={h} rx={6} fill={i === 7 ? C.ember : i === 6 ? C.ink : "#D7DBE1"} />;
          })}
        </Svg>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt style={{ fontSize: 11, color: C.muted, fontFamily: F.bold }}>{data.volume[0].label}</Txt>
          <Txt style={{ fontSize: 11, color: C.muted, fontFamily: F.bold }}>This week so far: {num(data.thisWeekKg)} kg</Txt>
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>Body weight</Txt>
            <Display style={{ fontSize: 26, marginTop: 4 }}>{data.bodyWeight.latestKg != null ? `${kg(data.bodyWeight.latestKg)} kg` : "—"}</Display>
          </View>
          {data.bodyWeight.changeKg != null ? <Chip text={`${data.bodyWeight.changeKg > 0 ? "+" : ""}${kg(data.bodyWeight.changeKg)} kg since start`} kind="sky" /> : null}
        </View>
        {pts.length > 1 ? (
          <Svg width="100%" height={120} viewBox="0 0 330 120" style={{ marginTop: 10 }} accessibilityLabel="Body weight trend">
            <Polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r={7} fill={C.ember} />
          </Svg>
        ) : <Txt style={{ color: C.muted, marginVertical: 12 }}>Log your weight weekly to see your trend.</Txt>}
        <Pressable accessibilityRole="button" onPress={() => setLogOpen(true)} style={{ marginTop: 8, height: 44, borderRadius: 14, backgroundColor: C.cloud, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon name="plus" size={18} /><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>Log weight</Txt>
        </Pressable>
      </Card>

      <Card>
        <Txt style={{ fontFamily: F.extrabold, marginBottom: 6 }}>Personal records</Txt>
        {data.prs.length === 0 ? <Txt style={{ color: C.muted }}>Your records will show up here as you lift heavier.</Txt> : data.prs.map((p) => (
          <View key={p.exerciseId} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line }}>
            <Icon name="trophy" size={18} color={C.emberDark} />
            <Txt style={{ flex: 1, fontFamily: F.bold, fontSize: 14 }}>{p.name}</Txt>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>{kg(p.weightKg)} kg × {p.reps}</Txt>
            <Txt style={{ fontSize: 12, fontFamily: F.extrabold, color: C.tealDark, width: 56, textAlign: "right" }}>{p.gainKg != null ? `+${kg(p.gainKg)} kg` : ""}</Txt>
          </View>
        ))}
      </Card>

      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Txt style={{ fontFamily: F.extrabold }}>{data.calendar.monthLabel}</Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Icon name="flame" size={18} color={C.ember} /><Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>{data.calendar.doneCount} sessions</Txt></View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <Txt key={i} style={{ width: `${100 / 7}%`, textAlign: "center", fontSize: 11, fontFamily: F.extrabold, color: C.muted, marginBottom: 6 }}>{d}</Txt>)}
          {Array.from({ length: data.calendar.firstWeekday }, (_, i) => <View key={`b${i}`} style={{ width: `${100 / 7}%` }} />)}
          {data.calendar.days.map((d) => {
            const st = d.status;
            const bg = st === "done" ? C.ember : st === "planned" || st === "future" ? C.cloud : "transparent";
            const fg = st === "done" ? C.ink : st === "missed" ? C.redDark : st === "future" || st === "planned" ? C.placeholder : C.muted;
            return (
              <View key={d.day} style={{ width: `${100 / 7}%`, padding: 2.5 }}>
                <View style={{ height: 36, borderRadius: 10, backgroundColor: bg, borderWidth: st === "missed" ? 2 : 0, borderColor: C.red, alignItems: "center", justifyContent: "center" }}>
                  <Txt style={{ fontSize: 13, fontFamily: st === "done" || st === "missed" ? F.extrabold : F.semibold, color: fg }}>{d.day}</Txt>
                </View>
              </View>
            );
          })}
        </View>
      </Card>

      <Modal visible={logOpen} transparent animationType="fade" onRequestClose={() => setLogOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(21,23,28,0.55)", justifyContent: "flex-end" }} onPress={() => setLogOpen(false)}>
          <Pressable style={{ backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>Log today's weight</Txt>
            <Field label="Weight in kg" value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder={data.bodyWeight.latestKg ? String(data.bodyWeight.latestKg) : "e.g. 72.4"} autoFocus />
            {msg ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{msg}</Txt> : null}
            <Button title="Save" onPress={save} loading={busy} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}
