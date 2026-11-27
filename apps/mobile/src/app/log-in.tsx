import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Avatar, Button, Display, Field, Screen, TopBar, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

const QUICK = [
  { label: "Continue as Sara", sub: "Client · Strength Foundations", initials: "SM", email: "sara.malik@mail.com", password: "StrideClient24" },
];

export default function LogIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const go = async (e: string, p: string, key: string) => {
    setErr(null); setBusy(key);
    try { await signIn(e, p); router.replace("/"); }
    catch (x) { setErr(x instanceof Error ? x.message : "Could not log in."); }
    finally { setBusy(null); }
  };

  return (
    <Screen bg={C.white}>
      <TopBar />
      <View style={{ gap: 6, marginTop: 4 }}>
        <Display style={{ fontSize: 30, lineHeight: 33 }}>Welcome back</Display>
        <Txt style={{ color: C.muted }}>Log in to see today's session.</Txt>
      </View>
      {QUICK.map((q) => (
        <Pressable key={q.email} accessibilityRole="button" onPress={() => go(q.email, q.password, q.email)}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 18, backgroundColor: C.ink, opacity: pressed ? 0.9 : 1 })}>
          <Avatar initials={q.initials} size={44} />
          <View style={{ flex: 1 }}>
            <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 16 }}>{busy === q.email ? "Signing in…" : q.label}</Txt>
            <Txt style={{ color: C.mutedLight, fontSize: 13 }}>{q.sub}</Txt>
          </View>
        </Pressable>
      ))}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><Txt style={{ color: C.muted, fontSize: 13 }}>or use your email</Txt><View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="you@email.com" />
      <Field label="Password" value={pw} onChangeText={setPw} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Your password" onSubmitEditing={() => go(email, pw, "form")} />
      {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
      <Button title="Log in" onPress={() => go(email, pw, "form")} loading={busy === "form"} disabled={!email || !pw} />
      <Pressable accessibilityRole="link" onPress={() => router.replace("/sign-up")} style={{ alignSelf: "center", padding: 8 }}>
        <Txt style={{ color: C.muted }}>New to Stride? <Txt style={{ fontFamily: F.extrabold, textDecorationLine: "underline" }}>Create an account</Txt></Txt>
      </Pressable>
    </Screen>
  );
}
