import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Button, Display, Eyebrow, Screen, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

type Opt = { value: string | number; title: string; desc: string };
const STEPS: { key: string; q: string; sub: string; options: Opt[] }[] = [
  { key: "goal", q: "What is your main goal?", sub: "We use this to pick your programme.", options: [
    { value: "strength", title: "Build strength", desc: "Get stronger on the big lifts" },
    { value: "fat_loss", title: "Lose fat", desc: "Drop body fat, keep your muscle" },
    { value: "general", title: "General fitness", desc: "Feel fitter and move better" },
    { value: "running", title: "Run better", desc: "A faster, stronger 5K" }] },
  { key: "experience", q: "How experienced are you?", sub: "Be honest, we adjust the weights for you.", options: [
    { value: "beginner", title: "New to training", desc: "Less than 6 months" },
    { value: "intermediate", title: "Some experience", desc: "Trained on and off for 1 to 2 years" },
    { value: "advanced", title: "Experienced", desc: "Consistent training for 3+ years" }] },
  { key: "equipment", q: "Where do you train?", sub: "Every exercise will match your equipment.", options: [
    { value: "gym", title: "Full gym", desc: "Barbells, racks, cables, machines" },
    { value: "home", title: "Home, no equipment", desc: "Bodyweight only" },
    { value: "dumbbells", title: "Dumbbells only", desc: "A pair of adjustable dumbbells" }] },
  { key: "daysPerWeek", q: "How many days a week?", sub: "Pick what you can keep up, not your best week.", options: [
    { value: 2, title: "2 days", desc: "Full body sessions" },
    { value: 3, title: "3 days", desc: "Full body or push / pull / legs" },
    { value: 4, title: "4 days", desc: "Upper / lower split" },
    { value: 5, title: "5 days", desc: "Higher volume split" }] },
  { key: "sessionLength", q: "How long is each session?", sub: "Including warm-up.", options: [
    { value: 30, title: "30 minutes", desc: "Short and focused" },
    { value: 45, title: "45 minutes", desc: "The sweet spot for most people" },
    { value: 60, title: "60 minutes", desc: "Room for extra accessory work" }] },
];

export default function Onboarding() {
  const { signOut } = useAuth();
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Record<string, string | number>>({});
  const cur = STEPS[step];
  const picked = ans[cur.key];

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else router.push({ pathname: "/recommendation", params: { a: JSON.stringify(ans) } });
  };

  return (
    <Screen padBottom={28}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={step ? "Previous step" : "Sign out"} onPress={() => (step ? setStep(step - 1) : signOut())}
          style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}>
          <Icon name="back" />
        </Pressable>
        <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
          {STEPS.map((_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? C.ember : C.line }} />)}
        </View>
      </View>
      <View style={{ gap: 10, marginTop: 10 }}>
        <Eyebrow>STEP {step + 1} OF {STEPS.length}</Eyebrow>
        <Display style={{ fontSize: 28, lineHeight: 31 }}>{cur.q}</Display>
        <Txt style={{ color: C.muted, marginBottom: 6 }}>{cur.sub}</Txt>
      </View>
      <View style={{ gap: 12 }}>
        {cur.options.map((o) => {
          const on = picked === o.value;
          return (
            <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setAns({ ...ans, [cur.key]: o.value })}
              style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16, paddingHorizontal: 18, minHeight: 76, borderRadius: 20, borderWidth: 2, borderColor: on ? C.ink : C.line, backgroundColor: on ? C.ink : C.white }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt style={{ fontFamily: F.extrabold, fontSize: 17, color: on ? C.white : C.ink }}>{o.title}</Txt>
                <Txt style={{ fontSize: 14, color: on ? C.mutedLight : C.muted }}>{o.desc}</Txt>
              </View>
              {on ? <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.ember, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={16} color={C.ink} width={3} /></View>
                : <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: C.line }} />}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1, minHeight: 16 }} />
      <Button title={step === STEPS.length - 1 ? "See my programme" : "Continue"} onPress={next} disabled={picked === undefined} />
    </Screen>
  );
}
