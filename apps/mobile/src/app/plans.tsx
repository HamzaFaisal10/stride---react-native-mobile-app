import { useState } from "react";
import { View } from "react-native";
import { Button, Chip, ErrorState, Loading, Screen, Segmented, TopBar, Txt, Display } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { C, F } from "@/lib/theme";

type Plan = { slug: string; name: string; priceMonthly: number; priceYearly: number; features: string[] };

export default function Plans() {
  const { refresh } = useAuth();
  const { data, error, loading, reload } = useApi<{ current: string; plans: Plan[] }>("/api/plans");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const choose = async (slug: string) => {
    setBusy(slug);
    try { await api("/api/plans", { body: { slug } }); await Promise.all([reload(), refresh()]); setDone(slug); } finally { setBusy(null); }
  };

  return (
    <Screen>
      <TopBar title="Choose your plan" />
      <Segmented value={cycle} onChange={setCycle} options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly · save 20%" }]} />
      {data.plans.map((p) => {
        const dark = p.slug === "coaching";
        const current = data.current === p.slug;
        const price = (cycle === "yearly" ? p.priceYearly : p.priceMonthly) / 100;
        const fg = dark ? C.white : C.ink;
        return (
          <View key={p.slug} style={{ backgroundColor: dark ? C.ink : C.white, borderRadius: 20, padding: 18, borderWidth: current && !dark ? 2 : 0, borderColor: C.ember, gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
              <Txt style={{ fontFamily: F.extrabold, fontSize: 18, color: fg }}>{p.name}</Txt>
              <Display style={{ fontSize: 24, color: fg }}>${price % 1 ? price.toFixed(2) : price}</Display>
            </View>
            <Txt style={{ textAlign: "right", fontSize: 12, color: dark ? C.mutedDark : C.muted, fontFamily: F.bold }}>{price === 0 ? "forever" : cycle === "yearly" ? "per month, billed yearly" : "per month"}</Txt>
            {current ? <Chip text="Your current plan" kind="orange" /> : null}
            <View style={{ gap: 8, marginTop: 10 }}>
              {p.features.map((f) => (
                <View key={f} style={{ flexDirection: "row", gap: 10 }}>
                  <Icon name="check" size={18} color={dark ? C.ember : C.emberDark} width={2.6} />
                  <Txt style={{ flex: 1, fontSize: 14, color: dark ? "#E5E7EB" : "#2B3038", lineHeight: 20 }}>{f}</Txt>
                </View>
              ))}
            </View>
            {!current ? <Button title={`Switch to ${p.name}`} kind={dark ? "primary" : "outline"} onPress={() => choose(p.slug)} loading={busy === p.slug} style={{ marginTop: 14 }} /> : null}
          </View>
        );
      })}
      {done ? <Txt style={{ textAlign: "center", color: C.tealDark, fontFamily: F.extrabold }}>You're now on the {data.plans.find((p) => p.slug === done)?.name} plan.</Txt> : null}
      <Txt style={{ textAlign: "center", fontSize: 12, color: C.muted }}>Cancel or change your plan any time.</Txt>
    </Screen>
  );
}
