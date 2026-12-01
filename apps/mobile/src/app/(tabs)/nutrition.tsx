import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bar, Card, Display, ErrorState, Loading, Ring, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { num } from "@/lib/format";
import { C, F } from "@/lib/theme";

type Nutrition = {
  dateLabel: string;
  targets: { calories: number; proteinG: number; carbsG: number; fatG: number };
  totals: { calories: number; proteinG: number; carbsG: number; fatG: number };
  meals: { meal: string; kcal: number; items: { id: string; name: string; servings: number; kcal: number; proteinG: number }[] }[];
};
const TITLE: Record<string, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snacks", dinner: "Dinner" };

export default function NutritionScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useApi<Nutrition>("/api/nutrition");
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const { targets: t, totals: x } = data;
  const left = t.calories - x.calories;
  const macros = [["Protein", x.proteinG, t.proteinG, C.ember], ["Carbs", x.carbsG, t.carbsG, C.teal], ["Fat", x.fatG, t.fatG, C.sky]] as const;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cloud }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
        <Display style={{ fontSize: 26 }}>Nutrition</Display>
        <Txt style={{ color: C.muted, fontFamily: F.bold, fontSize: 14 }}>Today</Txt>
      </View>
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <View style={{ width: 150, height: 150 }}>
            <Ring size={150} stroke={16} progress={x.calories / t.calories} color={left < 0 ? C.red : C.teal} track={C.cloud} />
            <View style={{ position: "absolute", inset: 0, top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
              <Display style={{ fontSize: 26 }}>{num(x.calories)}</Display>
              <Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>of {num(t.calories)} kcal</Txt>
            </View>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>{left >= 0 ? "Left today" : "Over target"}</Txt>
            <Display style={{ fontSize: 30, color: left < 0 ? C.redDark : C.ink }}>{num(Math.abs(left))}</Display>
            <Txt style={{ fontSize: 13, color: C.muted, lineHeight: 18 }}>Targets set from your goal and body weight</Txt>
          </View>
        </View>
        <View style={{ gap: 12, marginTop: 16 }}>
          {macros.map(([n, a, b, c]) => (
            <View key={n} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Txt style={{ fontFamily: F.extrabold, fontSize: 13 }}>{n}</Txt>
                <Txt style={{ color: C.muted, fontFamily: F.bold, fontSize: 13 }}>{a} / {b} g</Txt>
              </View>
              <Bar value={a / b} color={c} />
            </View>
          ))}
        </View>
      </Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt style={{ fontFamily: F.extrabold, fontSize: 16 }}>Meals</Txt>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/add-food", params: { meal: "snack", tab: "quick" } })} style={{ padding: 6 }}>
          <Txt style={{ color: C.emberDark, fontFamily: F.extrabold, fontSize: 14 }}>Quick add</Txt>
        </Pressable>
      </View>
      {data.meals.map((m) => (
        <View key={m.meal} style={{ backgroundColor: C.white, borderRadius: 18, padding: 12, paddingLeft: 16, gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontFamily: F.extrabold }}>{TITLE[m.meal]}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted }} numberOfLines={1}>{m.items.length ? m.items.map((i) => i.name).join(", ") : "Nothing logged yet"}</Txt>
            </View>
            {m.kcal ? <Txt style={{ fontFamily: F.extrabold }}>{num(m.kcal)} kcal</Txt> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={`Add food to ${TITLE[m.meal]}`} onPress={() => router.push({ pathname: "/add-food", params: { meal: m.meal } })}
              style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: m.kcal ? C.cloud : C.ember, alignItems: "center", justifyContent: "center" }}>
              <Icon name="plus" size={20} />
            </Pressable>
          </View>
          {m.items.map((i) => (
            <View key={i.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line }}>
              <Txt style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{i.name}{i.servings !== 1 ? ` × ${i.servings}` : ""}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.bold }}>{i.kcal} kcal · P {i.proteinG}</Txt>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${i.name}`} onPress={async () => { await api(`/api/meals/${i.id}`, { method: "DELETE" }); reload(); }} style={{ padding: 6 }}>
                <Icon name="close" size={16} color={C.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
