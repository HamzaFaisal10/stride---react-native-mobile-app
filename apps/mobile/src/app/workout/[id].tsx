import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { Button, Display, ErrorState, Loading, Ring, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { Demo } from "@/components/Demo";
import { api } from "@/lib/api";
import { clock, kg, repsLabel } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { store, type WorkoutResult } from "@/lib/store";
import { C, F } from "@/lib/theme";
import type { SessionDetail } from "../session/[id]";

type SetEntry = { kg: number | null; reps: number; done: boolean };
type Item = { exerciseId: string; slug: string; name: string; videoUrl: string | null; timed: boolean; restSec: number; targetReps: number; sets: SetEntry[] };
type ExerciseInfo = { steps: string[]; works: string; alternatives: { id: string; slug: string; name: string; tag: string }[] };

const stepFor = (w: number | null) => (w != null && w < 20 ? 1 : 2.5);

export default function Workout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);
  const [rest, setRest] = useState<{ left: number; total: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const startedAt = useRef(new Date());
  const [sheet, setSheet] = useState<null | "howto" | "swap" | "leave" | "finish">(null);
  const [info, setInfo] = useState<ExerciseInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, alertMsg] = useState<string | null>(null);

  const load = () => {
    setErr(null);
    api<SessionDetail>(`/api/sessions/${id}`).then((s) => {
      if (s.status === "done") { router.replace(`/session/${id}`); return; }
      setSession(s);
      setItems(s.exercises.map((e) => ({
        exerciseId: e.exerciseId, slug: e.slug, name: e.name, videoUrl: e.videoUrl, timed: e.timed, restSec: e.restSec, targetReps: e.reps,
        sets: Array.from({ length: e.sets }, () => ({ kg: e.suggestedKg ?? e.weightKg, reps: e.reps, done: false })),
      })));
    }).catch((e) => setErr(e.message));
  };
  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // One clock drives the elapsed time and the rest countdown.
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      setRest((r) => {
        if (!r) return r;
        if (r.left <= 1) { success(); return null; }
        return { ...r, left: r.left - 1 };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const cur = items[idx];
  const activeSet = cur ? cur.sets.findIndex((x) => !x.done) : -1;
  const totalDone = useMemo(() => items.reduce((n, it) => n + it.sets.filter((x) => x.done).length, 0), [items]);
  const totalSets = useMemo(() => items.reduce((n, it) => n + it.sets.length, 0), [items]);
  const allDone = totalSets > 0 && totalDone === totalSets;

  const loadInfo = async (slug: string) => { setInfo(null); try { setInfo(await api<ExerciseInfo>(`/api/exercises/${slug}`)); } catch { setInfo({ steps: [], works: "", alternatives: [] }); } };

  if (err) return <ErrorState message={err} onRetry={load} />;
  if (!session || !cur) return <Loading dark />;

  const update = (si: number, patch: Partial<SetEntry>) =>
    setItems((all) => all.map((it, i) => (i !== idx ? it : { ...it, sets: it.sets.map((x, j) => (j === si ? { ...x, ...patch } : x)) })));

  const completeSet = () => {
    if (activeSet < 0) return;
    tick();
    update(activeSet, { done: true });
    const lastOfExercise = activeSet === cur.sets.length - 1;
    const lastOverall = lastOfExercise && idx === items.length - 1;
    if (lastOfExercise && !lastOverall) setIdx(idx + 1);
    if (!lastOverall && cur.restSec > 0) setRest({ left: cur.restSec, total: cur.restSec });
    if (lastOverall) setSheet("finish");
  };

  const finish = async () => {
    setSaving(true);
    try {
      const sets = items.flatMap((it) => it.sets.map((x, i) => ({ ...x, setNo: i + 1, exerciseId: it.exerciseId })).filter((x) => x.done))
        .map((x) => ({ exerciseId: x.exerciseId, setNo: x.setNo, reps: x.reps, weightKg: x.kg }));
      const r = await api<Omit<WorkoutResult, "date">>("/api/workouts", { body: { sessionId: session.id, startedAt: startedAt.current.toISOString(), sets } });
      store.lastWorkout = { ...r, date: session.dateLabel };
      success();
      router.replace("/summary");
    } catch (e) {
      setSaving(false);
      alertMsg(e instanceof Error ? e.message : "Could not save your workout.");
    }
  };
  const elapsed = Math.floor((now - startedAt.current.getTime()) / 1000);
  const next = (() => {
    if (activeSet >= 0) return { name: cur.name, set: activeSet + 1, ...cur.sets[activeSet], timed: cur.timed };
    const n = items[idx + 1];
    return n ? { name: n.name, set: 1, ...n.sets[0], timed: n.timed } : null;
  })();

  // ---------------- rest screen ----------------
  if (rest) {
    return (
      <View style={{ flex: 1, backgroundColor: C.ink, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 20 }}>
        <View style={{ maxWidth: 520, width: "100%", alignSelf: "center", flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt style={{ color: C.mutedLight, fontFamily: F.extrabold }}>{clock(elapsed)} elapsed</Txt>
            <Txt style={{ color: C.mutedLight, fontFamily: F.extrabold }}>{totalDone} / {totalSets} sets</Txt>
          </View>
          <View style={{ alignItems: "center", marginTop: 40 }}>
            <Ring size={280} stroke={18} progress={rest.left / rest.total} color={C.ember} track="#252931" />
            <View style={{ position: "absolute", top: 0, height: 280, alignItems: "center", justifyContent: "center", gap: 4 }}>
              <Txt style={{ color: C.ember, fontFamily: F.extrabold, letterSpacing: 3, fontSize: 13 }}>REST</Txt>
              <Display style={{ color: C.white, fontSize: 64, lineHeight: 68, fontVariant: ["tabular-nums"] }} >{clock(rest.left)}</Display>
              <Txt style={{ color: C.mutedDark, fontFamily: F.semibold }}>of {clock(rest.total)}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 24 }}>
            {[-15, 15].map((d) => (
              <Pressable key={d} accessibilityRole="button" onPress={() => setRest((r) => (r ? { left: Math.max(1, r.left + d), total: Math.max(r.total, r.left + d) } : r))}
                style={{ width: 96, height: 52, borderRadius: 16, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" }}>
                <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 16 }}>{d > 0 ? "+15 s" : "−15 s"}</Txt>
              </Pressable>
            ))}
          </View>
          {next ? (
            <View style={{ marginTop: 24, backgroundColor: C.ink2, borderRadius: 20, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Txt style={{ color: C.mutedDark, fontFamily: F.extrabold, fontSize: 11, letterSpacing: 1, width: 60 }}>NEXT UP</Txt>
              <Txt style={{ color: C.white, fontFamily: F.extrabold, flex: 1 }}>{next.name} · set {next.set} · {repsLabel(next.reps, next.timed)}{next.kg ? ` @ ${kg(next.kg)} kg` : ""}</Txt>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          <Button title="Skip rest" onPress={() => setRest(null)} />
        </View>
      </View>
    );
  }

  // ---------------- player ----------------
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 120, gap: 14, maxWidth: 520, width: "100%", alignSelf: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Leave workout" onPress={() => setSheet("leave")} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" }}>
            <Icon name="close" size={20} color={C.white} />
          </Pressable>
          <View style={{ flex: 1, flexDirection: "row", gap: 4 }}>
            {items.map((it, i) => {
              const d = it.sets.every((x) => x.done);
              return <Pressable key={i} accessibilityLabel={`Go to ${it.name}`} onPress={() => setIdx(i)} style={{ flex: 1, paddingVertical: 8 }}>
                <View style={{ height: 5, borderRadius: 3, backgroundColor: d ? C.ember : i === idx ? C.mutedLight : C.ink4 }} />
              </Pressable>;
            })}
          </View>
          <Txt style={{ color: C.mutedLight, fontFamily: F.extrabold, fontVariant: ["tabular-nums"] }}>{clock(elapsed)}</Txt>
        </View>

        {cur.videoUrl ? (
          <View>
            <Demo key={cur.videoUrl} url={cur.videoUrl} height={180} />
            <Pressable accessibilityRole="button" accessibilityLabel={`How to do ${cur.name}`} onPress={() => { setSheet("howto"); loadInfo(cur.slug); }}
              style={{ position: "absolute", right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.ember, paddingHorizontal: 14, height: 40, borderRadius: 20 }}>
              <Icon name="info" size={16} color={C.ink} /><Txt style={{ fontFamily: F.extrabold, color: C.ink, fontSize: 13 }}>How to</Txt>
            </Pressable>
          </View>
        ) : <Pressable accessibilityRole="button" accessibilityLabel={`How to do ${cur.name}`} onPress={() => { setSheet("howto"); loadInfo(cur.slug); }}
          style={{ height: 180, borderRadius: 20, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <Svg width="100%" height={180} viewBox="0 0 350 180" style={{ position: "absolute" }}>
            <Path d="M120 150h110M140 150V96h70v54M175 96V58" stroke={C.ink5} strokeWidth={6} strokeLinecap="round" fill="none" />
            <Path d="M110 58h130" stroke="#4A505B" strokeWidth={8} strokeLinecap="round" />
            <Circle cx={175} cy={42} r={12} fill={C.ink5} />
          </Svg>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.ember, paddingHorizontal: 16, height: 44, borderRadius: 22 }}>
            <Icon name="info" size={18} color={C.ink} />
            <Txt style={{ fontFamily: F.extrabold, color: C.ink }}>How to do it</Txt>
          </View>
        </Pressable>}

        <View>
          <Txt style={{ color: C.ember, fontFamily: F.extrabold, fontSize: 12, letterSpacing: 1.4 }}>EXERCISE {idx + 1} OF {items.length}{cur.restSec ? ` · REST ${cur.restSec} S` : ""}</Txt>
          <Display style={{ color: C.white, fontSize: 28, lineHeight: 31, marginTop: 6 }}>{cur.name}</Display>
        </View>

        <View style={{ flexDirection: "row", paddingHorizontal: 14 }}>
          {["SET", cur.timed ? "" : "KG", cur.timed ? "SECONDS" : "REPS"].map((h, i) => (
            <Txt key={i} style={{ color: C.mutedDark, fontFamily: F.extrabold, fontSize: 11, letterSpacing: 1, ...(i === 0 ? { width: 40 } : { flex: 1 }) }}>{h}</Txt>
          ))}
          <View style={{ width: 32 }} />
        </View>

        {cur.sets.map((x, si) => {
          const active = si === activeSet;
          if (active) {
            return (
              <View key={si} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 16, borderWidth: 2, borderColor: C.ember, backgroundColor: C.ink2 }}>
                <Display style={{ color: C.ember, fontSize: 18, width: 28 }}>{si + 1}</Display>
                {!cur.timed ? (
                  <Stepper value={x.kg == null ? "BW" : kg(x.kg)} label="weight"
                    onMinus={() => update(si, { kg: x.kg == null ? null : Math.max(0, +(x.kg - stepFor(x.kg)).toFixed(1)) })}
                    onPlus={() => update(si, { kg: x.kg == null ? null : +(x.kg + stepFor(x.kg)).toFixed(1) })} />
                ) : <View style={{ flex: 1 }} />}
                <Stepper value={String(x.reps)} label={cur.timed ? "seconds" : "reps"}
                  onMinus={() => update(si, { reps: Math.max(1, x.reps - (cur.timed ? 5 : 1)) })}
                  onPlus={() => update(si, { reps: x.reps + (cur.timed ? 5 : 1) })} />
              </View>
            );
          }
          return (
            <Pressable key={si} accessibilityRole="button" accessibilityLabel={x.done ? `Undo set ${si + 1}` : `Set ${si + 1}`} disabled={!x.done} onPress={() => update(si, { done: false })}
              style={{ flexDirection: "row", alignItems: "center", height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: x.done ? C.ink2 : "transparent", borderWidth: x.done ? 0 : 1.5, borderStyle: "dashed", borderColor: C.ink5 }}>
              <Txt style={{ width: 40, fontFamily: F.extrabold, fontSize: 17, color: x.done ? C.mutedDark : C.placeholder }}>{si + 1}</Txt>
              <Txt style={{ flex: 1, fontFamily: F.extrabold, fontSize: 17, color: x.done ? C.mutedDark : C.placeholder }}>{cur.timed ? "" : x.kg == null ? "BW" : kg(x.kg)}</Txt>
              <Txt style={{ flex: 1, fontFamily: F.extrabold, fontSize: 17, color: x.done ? C.mutedDark : C.placeholder }}>{x.reps}</Txt>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: x.done ? C.ember : "transparent", alignItems: "center", justifyContent: "center" }}>
                {x.done ? <Icon name="check" size={16} color={C.ink} width={3} /> : null}
              </View>
            </Pressable>
          );
        })}

        <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
          <Pressable accessibilityRole="button" disabled={idx === 0} onPress={() => setIdx(idx - 1)} style={{ flex: 1, height: 44, borderRadius: 14, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center", opacity: idx === 0 ? 0.4 : 1 }}>
            <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 14 }}>Previous</Txt>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={idx === items.length - 1} onPress={() => setIdx(idx + 1)} style={{ flex: 1, height: 44, borderRadius: 14, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center", opacity: idx === items.length - 1 ? 0.4 : 1 }}>
            <Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 14 }}>Next exercise</Txt>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => setSheet("finish")} style={{ alignSelf: "center", padding: 10 }}>
          <Txt style={{ color: C.mutedLight, fontFamily: F.extrabold, textDecorationLine: "underline" }}>Finish workout</Txt>
        </Pressable>
      </ScrollView>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingBottom: insets.bottom + 20, paddingTop: 12, backgroundColor: C.ink }}>
        <View style={{ flexDirection: "row", gap: 10, maxWidth: 520, width: "100%", alignSelf: "center" }}>
          <Button title="Swap" icon="swap" kind="ghostDark" onPress={() => { setSheet("swap"); loadInfo(cur.slug); }} />
          {activeSet >= 0 ? <Button title="Complete set" icon="check" onPress={completeSet} style={{ flex: 1 }} />
            : <Button title={allDone ? "Finish workout" : idx < items.length - 1 ? "Next exercise" : "Finish workout"} onPress={() => (idx < items.length - 1 && !allDone ? setIdx(idx + 1) : setSheet("finish"))} style={{ flex: 1 }} />}
        </View>
      </View>

      <Sheet visible={sheet !== null} onClose={() => setSheet(null)}>
        {sheet === "howto" ? (
          <>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>{cur.name}</Txt>
            {!info ? <ActivityIndicator color={C.ember} /> : <>
              {info.works ? <Txt style={{ color: C.muted }}>Works: {info.works}</Txt> : null}
              {info.steps.map((st, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 12 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 12 }}>{i + 1}</Txt></View>
                  <Txt style={{ flex: 1, lineHeight: 21 }}>{st}</Txt>
                </View>
              ))}
            </>}
            <Button title="Got it" kind="dark" onPress={() => setSheet(null)} />
          </>
        ) : sheet === "swap" ? (
          <>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>Swap {cur.name}</Txt>
            <Txt style={{ color: C.muted }}>Use an alternative for today. Your programme stays the same.</Txt>
            {!info ? <ActivityIndicator color={C.ember} /> : info.alternatives.length === 0 ? <Txt style={{ color: C.muted }}>No alternatives for this exercise.</Txt> :
              info.alternatives.map((a) => (
                <Pressable key={a.id} accessibilityRole="button" onPress={() => { setItems((all) => all.map((it, i) => (i === idx ? { ...it, exerciseId: a.id, slug: a.slug, name: a.name, videoUrl: null } : it))); setSheet(null); }}
                  style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, backgroundColor: C.cloud }}>
                  <Icon name="swap" color={C.emberDark} />
                  <Txt style={{ flex: 1, fontFamily: F.extrabold }}>{a.name}</Txt>
                  <Txt style={{ color: C.tealDark, fontFamily: F.bold, fontSize: 13 }}>{a.tag}</Txt>
                </Pressable>
              ))}
            <Button title="Cancel" kind="outline" onPress={() => setSheet(null)} />
          </>
        ) : sheet === "leave" ? (
          <>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>Leave this workout?</Txt>
            <Txt style={{ color: C.muted }}>{totalDone ? `You have ${totalDone} sets logged. Finish to save them, or leave without saving.` : "Nothing has been logged yet."}</Txt>
            {totalDone ? <Button title="Finish and save" onPress={finish} loading={saving} /> : null}
            <Button title="Leave without saving" kind="danger" onPress={() => { setSheet(null); router.back(); }} />
            <Button title="Keep training" kind="outline" onPress={() => setSheet(null)} />
          </>
        ) : sheet === "finish" ? (
          <>
            <Txt style={{ fontFamily: F.extrabold, fontSize: 18 }}>{allDone ? "All sets done!" : "Finish workout?"}</Txt>
            <Txt style={{ color: C.muted }}>{totalDone} of {totalSets} sets logged in {clock(elapsed)}.{!allDone && totalDone ? " Unfinished sets will not be saved." : ""}</Txt>
            {msg ? <Txt style={{ color: C.redDark, fontFamily: F.semibold }}>{msg}</Txt> : null}
            <Button title="Save workout" onPress={finish} loading={saving} disabled={!totalDone} />
            {!allDone ? <Button title="Keep training" kind="outline" onPress={() => setSheet(null)} /> : null}
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

function Stepper({ value, label, onMinus, onPlus }: { value: string; label: string; onMinus: () => void; onPlus: () => void }) {
  const b = { width: 44, height: 44, borderRadius: 14, backgroundColor: C.ink4, alignItems: "center" as const, justifyContent: "center" as const };
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Less ${label}`} onPress={onMinus} style={b}><Icon name="minus" size={18} color={C.white} /></Pressable>
      <Display style={{ flex: 1, textAlign: "center", color: C.white, fontSize: 22, fontVariant: ["tabular-nums"] }}>{value}</Display>
      <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} onPress={onPlus} style={b}><Icon name="plus" size={18} color={C.white} /></Pressable>
    </View>
  );
}

function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(21,23,28,0.6)", justifyContent: "flex-end" }} onPress={onClose}>
        <Pressable style={{ backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, maxWidth: 560, width: "100%", alignSelf: "center", maxHeight: "85%" }}>
          <ScrollView contentContainerStyle={{ gap: 12 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
