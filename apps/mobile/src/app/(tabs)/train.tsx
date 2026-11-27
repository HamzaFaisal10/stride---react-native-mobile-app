import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bar, Chip, Display, ErrorState, Eyebrow, Loading, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useApi } from "@/lib/useApi";
import { C, F } from "@/lib/theme";

type Programme = {
  programme: { name: string; weeks: number } | null;
  currentWeek: number; week: number; doneCount: number; totalCount: number; weeksDone: boolean[];
  sessions: { id: string; dow: string; dom: number; title: string; status: "done" | "missed" | "planned" | "today"; exerciseCount: number; minutes: number }[];
};

const STATUS = { done: ["Done", "teal"], missed: ["Missed", "red"], today: ["Today", "orange"], planned: ["Upcoming", "grey"] } as const;

export default function Train() {
  const insets = useSafeAreaInsets();
  const [week, setWeek] = useState<number | null>(null);
  const { data, error, loading, reload } = useApi<Programme>(`/api/programme${week ? `?week=${week}` : ""}`);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data?.programme) return <Loading />;
  const p = data.programme;
  const shown = week ?? data.currentWeek;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cloud }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <Display style={{ fontSize: 26 }}>Train</Display>
      <View style={{ backgroundColor: C.ink, borderRadius: 24, padding: 20, gap: 10 }}>
        <Eyebrow style={{ color: C.ember }}>CURRENT PROGRAMME</Eyebrow>
        <Display style={{ color: C.white, fontSize: 24, lineHeight: 26 }}>{p.name}</Display>
        <Txt style={{ color: C.mutedLight, fontSize: 14, fontFamily: F.semibold }}>Week {data.currentWeek} of {p.weeks} · {data.doneCount} of {data.totalCount} sessions done</Txt>
        <Bar value={data.doneCount / data.totalCount} color={C.ember} track={C.ink4} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {Array.from({ length: p.weeks }, (_, i) => i + 1).map((w) => {
          const on = w === shown;
          const done = data.weeksDone[w - 1];
          return (
            <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setWeek(w)}
              style={{ minWidth: 48, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.ink : done ? C.emberSoft : C.white }}>
              <Txt style={{ fontFamily: F.extrabold, fontSize: 14, color: on ? C.white : done ? C.emberText : C.muted }}>W{w}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>{shown === data.currentWeek ? "This week" : `Week ${shown}`}</Txt>
        <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.semibold }}>Tap a day to move it</Txt>
      </View>
      {data.sessions.map((x) => {
        const [label, kind] = STATUS[x.status];
        return (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push(`/session/${x.id}`)}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: 20, padding: 14, paddingHorizontal: 16, opacity: pressed ? 0.9 : 1 })}>
            <View style={{ width: 52 }}>
              <Txt style={{ fontSize: 11, fontFamily: F.extrabold, color: C.muted, letterSpacing: 0.6 }}>{x.dow}</Txt>
              <Display style={{ fontSize: 20 }}>{x.dom}</Display>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>{x.title}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted }}>{x.exerciseCount} exercises · {x.minutes} min</Txt>
            </View>
            <Chip text={label} kind={kind} />
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" onPress={() => router.push("/library")}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#C3C8D0", borderRadius: 20, padding: 14, paddingHorizontal: 16 }}>
        <Icon name="search" />
        <Txt style={{ flex: 1, fontFamily: F.extrabold }}>Exercise library</Txt>
        <Icon name="right" size={18} color={C.muted} />
      </Pressable>
    </ScrollView>
  );
}
