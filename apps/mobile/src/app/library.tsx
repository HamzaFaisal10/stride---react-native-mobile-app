import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErrorState, Loading, TopBar, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useApi } from "@/lib/useApi";
import { C, F } from "@/lib/theme";

type Ex = { id: string; slug: string; name: string; muscleGroup: string; equipment: string; level: string };
const MUSCLES = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];

export default function Library() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useApi<{ total: number; exercises: Ex[] }>("/api/exercises");
  const [q, setQ] = useState("");
  const [m, setM] = useState("All");
  const list = useMemo(() => (data?.exercises ?? []).filter((e) => (m === "All" || e.muscleGroup === m) && (!q || e.name.toLowerCase().includes(q.toLowerCase()) || e.equipment.toLowerCase().includes(q.toLowerCase()))), [data, q, m]);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  return (
    <View style={{ flex: 1, backgroundColor: C.cloud }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <TopBar title="Exercise library" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 52, borderRadius: 16, backgroundColor: C.white, paddingHorizontal: 16, borderWidth: 1.5, borderColor: C.line }}>
          <Icon name="search" size={20} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder={`Search ${data?.total ?? ""} exercises`} placeholderTextColor={C.placeholder} accessibilityLabel="Search exercises"
            style={[{ flex: 1, fontFamily: F.semibold, fontSize: 16, color: C.ink }, Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null]} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {MUSCLES.map((x) => (
            <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: m === x }} onPress={() => setM(x)}
              style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: "center", backgroundColor: m === x ? C.ink : C.white, borderWidth: 1.5, borderColor: m === x ? C.ink : C.line }}>
              <Txt style={{ fontFamily: F.extrabold, fontSize: 14, color: m === x ? C.white : C.ink }}>{x}</Txt>
            </Pressable>
          ))}
        </ScrollView>
        <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>{list.length} {list.length === 1 ? "exercise" : "exercises"}</Txt>
      </View>
      <FlatList data={list} keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24, paddingTop: 8, gap: 8, maxWidth: 560, width: "100%", alignSelf: "center" }}
        ListEmptyComponent={<Txt style={{ color: C.muted, textAlign: "center", marginTop: 32 }}>No exercises match “{q}”.</Txt>}
        renderItem={({ item: e }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/exercise/${e.slug}`)} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: 18, padding: 10, paddingRight: 14 }}>
            <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Icon name="dumbbell" size={24} color={C.ember} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontFamily: F.extrabold }}>{e.name}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted }}>{e.muscleGroup} · {e.equipment}</Txt>
            </View>
            <View style={{ backgroundColor: C.cloud, height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: "center" }}><Txt style={{ fontSize: 12, fontFamily: F.bold, color: C.muted }}>{e.level}</Txt></View>
          </Pressable>
        )} />
    </View>
  );
}
