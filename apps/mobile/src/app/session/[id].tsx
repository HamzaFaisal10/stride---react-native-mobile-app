import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Chip, Display, ErrorState, Eyebrow, Loading, Screen, TopBar, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { api, localDate } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { kg, repsLabel } from "@/lib/format";
import { C, F } from "@/lib/theme";

export type SessionDetail = {
  id: string; date: string; dateLabel: string; weekNo: number; dayNo: number; title: string; focus: string; status: string; minutes: number; setCount: number; canMove: boolean;
  log: { durationMin: number; volumeKg: number; setsCount: number } | null;
  exercises: { id: string; exerciseId: string; slug: string; name: string; muscleGroup: string; equipment: string; timed: boolean; sets: number; reps: number; weightKg: number | null; suggestedKg: number | null; restSec: number; notes: string | null; videoUrl: string | null }[];
};

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Session() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useApi<SessionDetail>(`/api/sessions/${id}`);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const done = data.status === "done";

  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const move = async (d: Date) => {
    setBusy(true); setMsg(null);
    try { await api(`/api/sessions/${data.id}/move`, { body: { date: localDate(d) } }); setMoving(false); await reload(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Could not move this session."); }
    finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cloud }}>
      <Screen padBottom={done ? 24 : 100}>
        <TopBar title="Session" />
        <View style={{ gap: 6 }}>
          <Eyebrow>WEEK {data.weekNo} · DAY {data.dayNo} · {data.dateLabel}</Eyebrow>
          <Display style={{ fontSize: 28, lineHeight: 30 }}>{data.title}</Display>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {done ? <Chip text="Done" kind="teal" /> : data.status === "missed" ? <Chip text="Missed" kind="red" /> : null}
            <Chip text={done && data.log ? `${data.log.durationMin} min` : `${data.minutes} min`} />
            <Chip text={`${data.setCount} sets`} />
            {data.canMove ? (
              <Pressable accessibilityRole="button" onPress={() => setMoving(true)} style={{ marginLeft: "auto", height: 36, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon name="calendar" size={16} /><Txt style={{ fontFamily: F.extrabold, fontSize: 13 }}>Move day</Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
        {data.exercises.map((e, i) => (
          <Pressable key={e.id} accessibilityRole="button" onPress={() => router.push(`/exercise/${e.slug}`)}
            style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: 18, padding: 12, paddingHorizontal: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Display style={{ color: C.ember, fontSize: 16 }}>{i + 1}</Display></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontFamily: F.extrabold }}>{e.name}</Txt>
              <Txt style={{ fontSize: 13, color: C.muted }}>{e.sets} × {repsLabel(e.reps, e.timed)}{e.suggestedKg ? ` · ${kg(e.suggestedKg)} kg` : ""}{e.restSec ? ` · rest ${e.restSec} s` : ""}</Txt>
            </View>
            <Icon name="right" size={18} color={C.muted} />
          </Pressable>
        ))}
      </Screen>
      {!done ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, backgroundColor: C.cloud }}>
          <Button title="Start workout" icon="play" onPress={() => router.push(`/workout/${data.id}`)} />
        </View>
      ) : null}
      <Modal visible={moving} transparent animationType="fade" onRequestClose={() => setMoving(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(21,23,28,0.55)", justifyContent: "flex-end" }} onPress={() => setMoving(false)}>
          <Pressable style={{ backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center" }}>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>Move {data.title}</Txt>
            <Txt style={{ color: C.muted }}>Pick a new day. If another session is on that day they swap places.</Txt>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {days.map((d, i) => {
                const on = localDate(d) === data.date;
                return (
                  <Pressable key={i} disabled={busy || on} accessibilityRole="button" onPress={() => move(d)}
                    style={{ width: "13%", minWidth: 44, height: 64, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.ink : C.cloud }}>
                    <Txt style={{ fontSize: 12, fontFamily: F.bold, color: on ? C.white : C.muted }}>{i === 0 ? "Today" : DAY[d.getDay()]}</Txt>
                    <Txt style={{ fontFamily: F.extrabold, color: on ? C.white : C.ink }}>{d.getDate()}</Txt>
                  </Pressable>
                );
              })}
            </View>
            {msg ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{msg}</Txt> : null}
            <Button title="Cancel" kind="outline" onPress={() => setMoving(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
