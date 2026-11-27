import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Redirect, router } from "expo-router";
import Svg, { Rect } from "react-native-svg";
import { Button, Display, Screen, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { kg, num } from "@/lib/format";
import { store } from "@/lib/store";
import { C, F } from "@/lib/theme";

const FEEL = ["Easy", "Good", "Hard", "Very hard", "Max"];
const CONFETTI: [number, number, number, string, number][] = [[30, 30, 14, C.ember, 30], [90, 14, 10, C.teal, -20], [160, 40, 14, C.sky, 60], [230, 18, 12, C.ember, -40], [300, 46, 14, C.ink, 15], [350, 20, 10, C.teal, 70], [60, 80, 10, C.sky, -60], [270, 90, 12, C.ember, 45], [330, 100, 8, C.red, 10], [120, 110, 8, C.ink, -30]];

export default function Summary() {
  const w = store.lastWorkout;
  const [feel, setFeel] = useState<number | null>(null);
  useEffect(() => { if (feel != null && w) api(`/api/workouts/${w.workoutId}/rating`, { body: { feeling: feel + 1 } }).catch(() => {}); }, [feel, w]);
  if (!w) return <Redirect href="/today" />;
  const [top, ...rest] = w.prs;

  return (
    <Screen>
      <Svg width="100%" height={110} viewBox="0 0 390 120" style={{ marginTop: -8 }}>
        {CONFETTI.map(([x, y, wd, c, r], i) => <Rect key={i} x={x} y={y} width={wd} height={6} rx={2} fill={c} transform={`rotate(${r} ${x} ${y})`} />)}
      </Svg>
      <View>
        <Display style={{ fontSize: 34, lineHeight: 35 }}>Workout complete</Display>
        <Txt style={{ color: C.muted, fontFamily: F.semibold, marginTop: 8 }}>{w.title} · {w.date.charAt(0) + w.date.slice(1).toLowerCase()}</Txt>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {[[String(w.durationMin), "min", "Duration"], [num(w.volumeKg), "kg", "Volume"], [String(w.setsCount), "", "Sets"]].map(([v, u, l]) => (
          <View key={l} style={{ flex: 1, backgroundColor: C.white, borderRadius: 18, padding: 14, gap: 2 }}>
            <Txt><Display style={{ fontSize: 22 }}>{v}</Display><Txt style={{ color: C.muted, fontFamily: F.bold, fontSize: 13 }}> {u}</Txt></Txt>
            <Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>{l}</Txt>
          </View>
        ))}
      </View>
      {top ? (
        <View style={{ backgroundColor: C.ink, borderRadius: 24, padding: 18, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Icon name="trophy" size={18} color={C.ember} /><Txt style={{ color: C.ember, fontFamily: F.extrabold, fontSize: 12, letterSpacing: 1.4 }}>NEW PERSONAL RECORD</Txt></View>
          <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 16 }}>{top.name}</Txt>
          <Display style={{ color: C.white, fontSize: 34 }}>{kg(top.weightKg)} kg × {top.reps}</Display>
          {top.previousWeightKg != null ? <Txt style={{ color: C.mutedDark, fontFamily: F.semibold, fontSize: 13 }}>Previous best {kg(top.previousWeightKg)} kg</Txt> : null}
        </View>
      ) : (
        <View style={{ backgroundColor: C.white, borderRadius: 20, padding: 16 }}>
          <Txt style={{ color: C.muted }}>No new records this time. Consistency is what builds them.</Txt>
        </View>
      )}
      {rest.map((p) => (
        <View key={p.exerciseId} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 18, padding: 12, paddingHorizontal: 16 }}>
          <Icon name="trophy" size={20} color={C.emberDark} /><Txt style={{ flex: 1, fontFamily: F.extrabold }}>{p.name}</Txt><Txt style={{ fontFamily: F.extrabold }}>{kg(p.weightKg)} kg × {p.reps}</Txt>
        </View>
      ))}
      <View>
        <Txt style={{ fontFamily: F.extrabold, marginBottom: 10 }}>How did that feel?</Txt>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {FEEL.map((l, i) => (
            <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: feel === i }} onPress={() => setFeel(i)}
              style={{ flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: feel === i ? C.ink : C.white, borderWidth: 1.5, borderColor: feel === i ? C.ink : C.line }}>
              <Txt style={{ fontSize: 12, fontFamily: F.extrabold, color: feel === i ? C.white : C.ink }}>{l}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flex: 1, minHeight: 12 }} />
      <Button title="Done" onPress={() => { store.lastWorkout = null; router.replace("/today"); }} />
    </Screen>
  );
}
