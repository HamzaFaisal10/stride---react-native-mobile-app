import { useEffect, useMemo, useState } from "react";
import { FlatList, Platform, Pressable, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Field, Segmented, TopBar, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api, localDate } from "@/lib/api";
import { C, F } from "@/lib/theme";

type Food = { id: string; name: string; serving: string; kcal: number; proteinG: number; carbsG: number; fatG: number };
const TITLE: Record<string, string> = { breakfast: "breakfast", lunch: "lunch", snack: "snacks", dinner: "dinner" };

export default function AddFood() {
  const { meal = "snack", tab: tab0 } = useLocalSearchParams<{ meal: string; tab?: string }>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<"recent" | "foods" | "quick">(tab0 === "quick" ? "quick" : "recent");
  const [q, setQ] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [recent, setRecent] = useState<Food[]>([]);
  const [sel, setSel] = useState<Record<string, number>>({});
  const [quick, setQuick] = useState({ name: "", kcal: "", p: "", c: "", f: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api<{ foods: Food[]; recent: Food[] }>(`/api/foods${q ? `?q=${encodeURIComponent(q)}` : ""}`).then((r) => {
        setFoods(r.foods); if (!q) setRecent(r.recent);
        if (q && tab === "recent") setTab("foods");
      }).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = useMemo(() => Object.fromEntries([...foods, ...recent].map((f) => [f.id, f])), [foods, recent]);
  const count = Object.keys(sel).length;
  const kcal = Object.entries(sel).reduce((n, [id, sv]) => n + (all[id]?.kcal ?? 0) * sv, 0);
  const list = tab === "recent" && recent.length ? recent : foods;

  const save = async () => {
    setErr(null); setBusy(true);
    try {
      if (tab === "quick") await api("/api/meals", { body: { date: localDate(), meal, quick: { name: quick.name, kcal: Number(quick.kcal), proteinG: Number(quick.p), carbsG: Number(quick.c), fatG: Number(quick.f) } } });
      else await api("/api/meals", { body: { date: localDate(), meal, items: Object.entries(sel).map(([foodId, servings]) => ({ foodId, servings })) } });
      router.back();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not save."); setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cloud }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <TopBar title={`Add to ${TITLE[meal] ?? "meal"}`} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 52, borderRadius: 16, backgroundColor: C.white, paddingHorizontal: 16, borderWidth: 1.5, borderColor: C.line }}>
          <Icon name="search" size={20} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search foods" placeholderTextColor={C.placeholder} accessibilityLabel="Search foods"
            style={[{ flex: 1, fontFamily: F.semibold, fontSize: 16, color: C.ink }, Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null]} />
        </View>
        <Segmented value={tab} onChange={setTab} options={[{ value: "recent", label: "Recent" }, { value: "foods", label: "Foods" }, { value: "quick", label: "Quick add" }]} />
      </View>
      {tab === "quick" ? (
        <View style={{ padding: 20, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
          <Field label="What did you eat?" value={quick.name} onChangeText={(v) => setQuick({ ...quick, name: v })} placeholder="e.g. Chicken wrap" />
          <Field label="Calories" value={quick.kcal} onChangeText={(v) => setQuick({ ...quick, kcal: v })} keyboardType="number-pad" placeholder="kcal" />
          <View style={{ flexDirection: "row", gap: 10 }}>
            {(["p", "c", "f"] as const).map((k) => (
              <View key={k} style={{ flex: 1 }}><Field label={{ p: "Protein g", c: "Carbs g", f: "Fat g" }[k]} value={quick[k]} onChangeText={(v) => setQuick({ ...quick, [k]: v })} keyboardType="number-pad" placeholder="0" /></View>
            ))}
          </View>
        </View>
      ) : (
        <FlatList data={list} keyExtractor={(f) => f.id}
          contentContainerStyle={{ padding: 20, paddingTop: 12, paddingBottom: 120, gap: 8, maxWidth: 560, width: "100%", alignSelf: "center" }}
          ListEmptyComponent={<Txt style={{ color: C.muted, textAlign: "center", marginTop: 24 }}>{q ? `No foods match “${q}”. Try Quick add.` : "Loading foods…"}</Txt>}
          renderItem={({ item: f }) => {
            const on = sel[f.id] != null;
            return (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 18, padding: 12, paddingLeft: 16 }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt style={{ fontFamily: F.extrabold }}>{f.name}</Txt>
                  <Txt style={{ fontSize: 13, color: C.muted }}>{f.serving} · {f.kcal} kcal</Txt>
                  <Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>P {Math.round(f.proteinG)}  C {Math.round(f.carbsG)}  F {Math.round(f.fatG)}</Txt>
                </View>
                {on ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Fewer servings" onPress={() => setSel((s) => { const n = { ...s }; if (n[f.id] <= 0.5) delete n[f.id]; else n[f.id] = n[f.id] - 0.5; return n; })}
                      style={{ width: 36, height: 44, borderRadius: 12, backgroundColor: C.cloud, alignItems: "center", justifyContent: "center" }}><Icon name="minus" size={16} /></Pressable>
                    <Txt style={{ fontFamily: F.extrabold, width: 34, textAlign: "center" }}>×{sel[f.id]}</Txt>
                    <Pressable accessibilityRole="button" accessibilityLabel="More servings" onPress={() => setSel((s) => ({ ...s, [f.id]: s[f.id] + 0.5 }))}
                      style={{ width: 36, height: 44, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Icon name="plus" size={16} color={C.white} /></Pressable>
                  </View>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Add ${f.name}`} onPress={() => setSel((s) => ({ ...s, [f.id]: 1 }))}
                    style={{ width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center" }}><Icon name="plus" size={20} /></Pressable>
                )}
              </View>
            );
          }} />
      )}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 20, gap: 8, backgroundColor: C.cloud, borderTopWidth: 1, borderTopColor: C.line }}>
        {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold, textAlign: "center" }}>{err}</Txt> : null}
        {tab === "quick"
          ? <Button title="Add to log" onPress={save} loading={busy} disabled={!quick.name || !quick.kcal} />
          : <Button title={count ? `Add ${count} ${count === 1 ? "item" : "items"} · ${Math.round(kcal)} kcal` : "Select foods to add"} onPress={save} loading={busy} disabled={!count} />}
      </View>
    </View>
  );
}
