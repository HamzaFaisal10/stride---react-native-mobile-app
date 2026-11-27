import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Svg, { Rect } from "react-native-svg";
import { Avatar, Button, Card, Chip, Display, ErrorState, Field, Loading, Screen, TopBar, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

type Preview = { programme: { name: string; description: string; weeks: number; daysPerWeek: number; sessionLength: number }; reasons: { label: string; value: string }[] };

export default function Recommendation() {
  const { a } = useLocalSearchParams<{ a: string }>();
  const { refresh } = useAuth();
  const [data, setData] = useState<Preview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [weight, setWeight] = useState("");
  const [busy, setBusy] = useState(false);
  const answers = (() => { try { return JSON.parse(a ?? "{}"); } catch { return {}; } })();

  const load = () => { setErr(null); api<Preview>("/api/onboarding/preview", { body: answers }).then(setData).catch((e) => setErr(e.message)); };
  useEffect(load, [a]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setBusy(true);
    try {
      const w = parseFloat(weight.replace(",", "."));
      await api("/api/onboarding", { body: { ...answers, weightKg: isFinite(w) ? w : undefined } });
      await refresh();
      router.replace("/today");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not start your programme."); setBusy(false); }
  };

  if (err && !data) return <ErrorState message={err} onRetry={load} />;
  if (!data) return <Loading />;
  const p = data.programme;
  return (
    <Screen>
      <TopBar title="Your programme" />
      <View style={{ backgroundColor: C.ink, borderRadius: 24, overflow: "hidden" }}>
        <Svg width="100%" height={130} viewBox="0 0 350 130" preserveAspectRatio="xMidYMid slice">
          {[[150, 1], [180, 0.7], [210, 0.45], [240, 0.25]].map(([x, o]) => <Rect key={x} x={x} y={-60} width={14} height={320} fill={C.ember} opacity={o} transform="rotate(28 170 90)" />)}
        </Svg>
        <View style={{ position: "absolute", left: 20, top: 18 }}><Chip text="Recommended for you" kind="orange" /></View>
        <View style={{ padding: 20, paddingTop: 0, gap: 8 }}>
          <Display style={{ color: C.white, fontSize: 28, lineHeight: 30 }}>{p.name}</Display>
          <Txt style={{ color: C.mutedLight, fontSize: 14, fontFamily: F.semibold }}>{p.weeks} weeks · {p.daysPerWeek} days a week · {p.sessionLength} min</Txt>
          <Txt style={{ color: "#E5E7EB", fontSize: 14, lineHeight: 21 }}>{p.description}</Txt>
        </View>
      </View>
      <Card style={{ gap: 10 }}>
        <Txt style={{ fontFamily: F.extrabold }}>Why we picked this</Txt>
        {data.reasons.map((r) => (
          <View key={r.label} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.emberSoft, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={14} color={C.emberDark} width={3} /></View>
            <Txt style={{ color: C.muted, width: 84 }}>{r.label}</Txt>
            <Txt style={{ fontFamily: F.extrabold, flex: 1 }}>{r.value}</Txt>
          </View>
        ))}
      </Card>
      <Card>
        <Field label="Your weight in kg (for nutrition targets)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="e.g. 72.5" />
      </Card>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Avatar initials="RH" size={44} />
        <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.extrabold }}>Coach Ryan Hale</Txt><Txt style={{ color: C.muted, fontSize: 13 }}>Stride Performance · strength coach</Txt></View>
      </Card>
      {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
      <Button title="Start programme" onPress={start} loading={busy} />
    </Screen>
  );
}
