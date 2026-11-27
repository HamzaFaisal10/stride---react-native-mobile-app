import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Button, Display, Field, Screen, TopBar, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

export default function SignUp() {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(null);
    if (name.trim().length < 2) return setErr("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter a valid email address.");
    if (pw.length < 8 || !/\d/.test(pw)) return setErr("Password needs at least 8 characters and one number.");
    setBusy(true);
    try { await signUp(name, email, pw); router.replace("/onboarding"); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not create your account."); }
    finally { setBusy(false); }
  };

  return (
    <Screen bg={C.white}>
      <TopBar />
      <View style={{ gap: 6, marginTop: 4 }}>
        <Display style={{ fontSize: 30, lineHeight: 33 }}>Create your account</Display>
        <Txt style={{ color: C.muted }}>Takes a minute. Then we build your plan.</Txt>
      </View>
      <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" placeholder="Your name" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="you@email.com" />
      <Field label="Password" value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="At least 8 characters, one number" onSubmitEditing={submit} />
      {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
      <Txt style={{ color: C.muted, fontSize: 13 }}>By creating an account you agree to the Terms and Privacy Policy.</Txt>
      <Button title="Create account" onPress={submit} loading={busy} />
      <Pressable accessibilityRole="link" onPress={() => router.replace("/log-in")} style={{ alignSelf: "center", padding: 8 }}>
        <Txt style={{ color: C.muted }}>Already have an account? <Txt style={{ fontFamily: F.extrabold, textDecorationLine: "underline" }}>Log in</Txt></Txt>
      </Pressable>
    </Screen>
  );
}
