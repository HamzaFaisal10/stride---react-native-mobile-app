import { useState } from "react";
import { Platform, Switch } from "react-native";
import { api } from "@/lib/api";
import { syncReminders } from "@/lib/notifications";
import { Modal, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Avatar, Button, Card, Chip, Screen, TopBar, Txt, initials } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/lib/auth";
import { C, F } from "@/lib/theme";

const PLAN: Record<string, string> = { free: "Free plan", pro: "Pro plan", coaching: "Coaching plan" };

export default function Profile() {
  const { me, signOut, deleteAccount, refresh } = useAuth();
  const [notif, setNotif] = useState(me?.profile?.notifications ?? { workouts: true, checkins: true, messages: true });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!me) return null;
  const p = me.profile;
  const toggle = async (k: keyof typeof notif) => {
    const next = { ...notif, [k]: !notif[k] };
    setNotif(next);
    await api("/api/profile", { method: "PATCH", body: { notifications: next } }).catch(() => {});
    syncReminders({ workouts: next.workouts, checkins: next.checkins, time: p?.reminderTime ?? "07:00", checkinDay: p?.checkinDay ?? 6 }).catch(() => {});
    refresh();
  };
  const NOTIF: [keyof typeof notif, string, string][] = [
    ["workouts", "Workout reminders", `Training days at ${p?.reminderTime ?? "07:00"}`],
    ["checkins", "Check-in reminder", "Sundays at 6:00 PM"],
    ["messages", "Coach messages", "When your coach replies"],
  ];
  const rows: [string, string][] = [
    ["Daily calories", p?.calories ? `${p.calories} kcal` : "—"],
    ["Protein / carbs / fat", p ? `${p.proteinG} / ${p.carbsG} / ${p.fatG} g` : "—"],
    ["My coach", me.coach?.name ?? "—"],
    ["Units", "kg · cm"],
  ];

  return (
    <Screen>
      <TopBar title="Profile" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 6 }}>
        <Avatar initials={initials(me.user.name)} size={72} bg={C.ink} color={C.white} />
        <View style={{ gap: 6, flex: 1 }}>
          <Txt style={{ fontSize: 20, fontFamily: F.extrabold }}>{me.user.name}</Txt>
          <Txt style={{ color: C.muted }}>{me.user.email}</Txt>
          <Chip text={PLAN[me.user.plan] ?? "Free plan"} kind="orange" />
        </View>
      </View>
      <Card onPress={() => router.push("/plans")} dark style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16 }}>
        <Icon name="card" color={C.ember} />
        <View style={{ flex: 1 }}><Txt style={{ color: C.white, fontFamily: F.extrabold }}>{"Plan & billing"}</Txt><Txt style={{ color: C.mutedLight, fontSize: 13 }}>{PLAN[me.user.plan] ?? "Free plan"} · change any time</Txt></View>
        <Icon name="right" size={18} color={C.white} />
      </Card>
      <Card style={{ paddingVertical: 8 }}>
        <Txt style={{ fontFamily: F.extrabold, marginBottom: 4 }}>Notifications</Txt>
        {NOTIF.map(([k, t, d]) => (
          <View key={k} style={{ flexDirection: "row", alignItems: "center", minHeight: 60, borderTopWidth: 1, borderTopColor: C.line, gap: 12 }}>
            <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.bold }}>{t}</Txt><Txt style={{ color: C.muted, fontSize: 13 }}>{d}</Txt></View>
            <Switch value={notif[k]} onValueChange={() => toggle(k)} accessibilityLabel={t} trackColor={{ true: C.ember, false: "#C3C8D0" }} thumbColor={C.white} {...(Platform.OS === "web" ? { activeThumbColor: C.white } : {})} />
          </View>
        ))}
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        {rows.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: "row", alignItems: "center", minHeight: 52, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Txt style={{ flex: 1, fontFamily: F.bold }}>{k}</Txt><Txt style={{ color: C.muted }}>{v}</Txt>
          </View>
        ))}
      </Card>
      <Button title="Log out" kind="outline" icon="logout" onPress={async () => { await signOut(); router.replace("/welcome"); }} />
      <Pressable accessibilityRole="button" onPress={() => setConfirm(true)} style={{ alignSelf: "center", padding: 12 }}>
        <Txt style={{ color: C.redDark, fontFamily: F.extrabold }}>Delete account</Txt>
      </Pressable>
      <Modal visible={confirm} transparent animationType="fade" onRequestClose={() => setConfirm(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(21,23,28,0.55)", justifyContent: "flex-end" }} onPress={() => setConfirm(false)}>
          <Pressable style={{ backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
            <Icon name="info" color={C.redDark} />
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>Delete your account?</Txt>
            <Txt style={{ color: C.muted }}>This permanently removes your profile, workouts, check-ins and messages. It cannot be undone.</Txt>
            {err ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{err}</Txt> : null}
            <Button title="Delete my account" kind="danger" loading={busy} onPress={async () => {
              setBusy(true); setErr(null);
              try { await deleteAccount(); router.replace("/welcome"); } catch (e) { setErr(e instanceof Error ? e.message : "Could not delete account."); setBusy(false); }
            }} />
            <Button title="Keep my account" kind="outline" onPress={() => setConfirm(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
