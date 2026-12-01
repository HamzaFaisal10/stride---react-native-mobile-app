import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import {
  addDays, diffDays, e1rm, macroTargets, MONTH_SHORT, parseISODate, prettyDate, recommendProgramme, startOfWeek, WEEKDAY_SHORT,
  type OnboardingAnswers,
} from "@stride/shared";
import { db } from "@/db";
import * as s from "@/db/schema";
import { HttpError } from "./http";
import { assignProgramme } from "./programme";
import { signMedia } from "./media";

export async function getMe(uid: string) {
  const [u] = await db.select().from(s.user).where(eq(s.user.id, uid));
  if (!u) throw new HttpError(404, "Account not found.");
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, uid));
  const coach = u.coachId ? (await db.select({ id: s.user.id, name: s.user.name }).from(s.user).where(eq(s.user.id, u.coachId)))[0] : null;
  return {
    user: { id: u.id, name: u.name, email: u.email, role: u.role, plan: u.plan },
    profile: p ?? null,
    onboarded: !!p?.onboardedAt,
    coach,
  };
}

export async function activeAssignment(uid: string) {
  const [a] = await db.select().from(s.assignments).where(and(eq(s.assignments.clientId, uid), eq(s.assignments.active, true))).orderBy(desc(s.assignments.createdAt)).limit(1);
  if (!a) return null;
  const [p] = await db.select().from(s.programmes).where(eq(s.programmes.id, a.programmeId));
  return { assignment: a, programme: p };
}

// ---------------- onboarding ----------------
export async function previewRecommendation(a: OnboardingAnswers) {
  const rec = recommendProgramme(a);
  const [p] = await db.select().from(s.programmes).where(eq(s.programmes.slug, rec.programmeSlug));
  return { programme: p, reasons: rec.reasons };
}

export async function completeOnboarding(uid: string, a: OnboardingAnswers & { weightKg?: number }, today: string) {
  const { programme } = await previewRecommendation(a);
  const weight = a.weightKg && a.weightKg > 30 && a.weightKg < 250 ? a.weightKg : 70;
  const t = macroTargets(a.goal, weight);
  const values = {
    goal: a.goal, experience: a.experience, equipment: a.equipment, daysPerWeek: a.daysPerWeek, sessionLength: a.sessionLength,
    startWeightKg: weight, calories: t.calories, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG, onboardedAt: new Date(),
  };
  await db.insert(s.profiles).values({ userId: uid, ...values }).onConflictDoUpdate({ target: s.profiles.userId, set: values });
  const [coach] = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.role, "coach")).limit(1);
  if (coach) {
    await db.update(s.user).set({ coachId: coach.id }).where(eq(s.user.id, uid));
    const existing = await db.select().from(s.threads).where(and(eq(s.threads.clientId, uid), eq(s.threads.coachId, coach.id)));
    const thread = existing[0] ?? (await db.insert(s.threads).values({ clientId: uid, coachId: coach.id }).returning())[0];
    if (!existing[0]) {
      await db.insert(s.messages).values({ threadId: thread.id, senderId: coach.id, text: `Welcome to Stride! I've put you on ${programme.name}. Your first session is on your Today screen. Message me any time.` });
    }
  }
  await db.insert(s.bodyMetrics).values({ clientId: uid, date: today, weightKg: weight });
  // New clients start today: session 1 is on today's card instead of earlier days showing as missed.
  await assignProgramme(db, uid, programme.id, today, false);
  return { programmeId: programme.id };
}

// ---------------- schedule helpers ----------------
type SessionRow = typeof s.scheduledSessions.$inferSelect;

async function sessionsBetween(uid: string, from: string, to: string) {
  return db.select().from(s.scheduledSessions)
    .where(and(eq(s.scheduledSessions.clientId, uid), gte(s.scheduledSessions.date, from), lte(s.scheduledSessions.date, to)))
    .orderBy(asc(s.scheduledSessions.date));
}

/** A session is only shown as missed once it is more than a day old, so yesterday's can still be caught up. */
function displayStatus(x: SessionRow, today: string) {
  if (x.status === "done") return "done";
  if (x.date < addDays(today, -1)) return "missed";
  return "planned";
}

async function streaks(uid: string, today: string) {
  const all = await db.select().from(s.scheduledSessions).where(and(eq(s.scheduledSessions.clientId, uid), lte(s.scheduledSessions.date, today))).orderBy(asc(s.scheduledSessions.date));
  if (!all.length) return { current: 0, best: 0 };
  const byDate = new Map(all.map((x) => [x.date, x]));
  const start = all[0].date;
  let run = 0, best = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const x = byDate.get(d);
    if (!x) { run++; }
    else if (x.status === "done") { run++; }
    else if (d >= addDays(today, -1)) { /* still open, do not break */ }
    else { run = 0; }
    best = Math.max(best, run);
  }
  return { current: run, best };
}

async function dayInfo(dayIds: string[]) {
  if (!dayIds.length) return { days: {} as Record<string, typeof s.programmeDays.$inferSelect>, ex: [] as { dayId: string; equipment: string; restSec: number; sets: number }[] };
  const days = await db.select().from(s.programmeDays).where(inArray(s.programmeDays.id, dayIds));
  const ex = await db.select({ dayId: s.dayExercises.dayId, equipment: s.exercises.equipment, restSec: s.dayExercises.restSec, sets: s.dayExercises.sets })
    .from(s.dayExercises).innerJoin(s.exercises, eq(s.exercises.id, s.dayExercises.exerciseId)).where(inArray(s.dayExercises.dayId, dayIds));
  return { days: Object.fromEntries(days.map((d) => [d.id, d])), ex };
}

function summarise(dayId: string, ex: { dayId: string; equipment: string; restSec: number; sets: number }[], sessionLength: number) {
  const items = ex.filter((e) => e.dayId === dayId);
  const eq = [...new Set(items.map((i) => i.equipment).filter((e) => e !== "None" && e !== "Bodyweight"))].map((e) => e.toLowerCase());
  return { exerciseCount: items.length, setCount: items.reduce((n, i) => n + i.sets, 0), minutes: sessionLength, equipment: eq.length ? eq.join(", ") : "no equipment" };
}

// ---------------- today ----------------
export async function getToday(uid: string, today: string) {
  const me = await getMe(uid);
  const act = await activeAssignment(uid);
  const monday = startOfWeek(today);
  const weekSessions = await sessionsBetween(uid, monday, addDays(monday, 6));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const x = weekSessions.find((w) => w.date === date);
    return {
      date, label: WEEKDAY_SHORT[i], dayOfMonth: parseISODate(date).getUTCDate(),
      status: date === today ? (x?.status === "done" ? "done" : "today") : x ? displayStatus(x, today) : "rest",
      hasSession: !!x, sessionId: x?.id ?? null,
    };
  });

  // Today's session, else yesterday's open one, else the next planned session.
  const open = await db.select().from(s.scheduledSessions)
    .where(and(eq(s.scheduledSessions.clientId, uid), eq(s.scheduledSessions.status, "planned"), gte(s.scheduledSessions.date, addDays(today, -1))))
    .orderBy(asc(s.scheduledSessions.date)).limit(3);
  const pick = open.find((x) => x.date === today) ?? open.find((x) => x.date === addDays(today, -1)) ?? open[0] ?? null;
  let session = null;
  if (pick && act) {
    const { days, ex } = await dayInfo([pick.dayId]);
    const label = pick.date === today ? "TODAY" : pick.date < today ? "FROM YESTERDAY" : `NEXT UP · ${prettyDate(pick.date).toUpperCase()}`;
    session = { id: pick.id, date: pick.date, weekNo: pick.weekNo, dayNo: days[pick.dayId].dayIndex + 1, title: days[pick.dayId].title, label, ...summarise(pick.dayId, ex, act.programme.sessionLength) };
  }
  const doneToday = weekSessions.find((w) => w.date === today && w.status === "done");

  const [st, note, nutrition] = await Promise.all([streaks(uid, today), latestCoachMessage(uid), nutritionTotals(uid, today)]);
  return {
    firstName: me.user.name.split(" ")[0],
    dateLabel: prettyDate(today).toUpperCase(),
    week, streak: st.current, bestStreak: st.best,
    programme: act ? { name: act.programme.name, weeks: act.programme.weeks, weekNo: Math.min(act.programme.weeks, Math.floor(diffDays(today, act.assignment.startDate) / 7) + 1) } : null,
    session, doneToday: !!doneToday,
    coachNote: note,
    nutrition: { calories: me.profile?.calories ?? 2200, eaten: nutrition.kcal, proteinTarget: me.profile?.proteinG ?? 140, protein: Math.round(nutrition.protein) },
  };
}

async function latestCoachMessage(uid: string) {
  const [t] = await db.select().from(s.threads).where(eq(s.threads.clientId, uid)).limit(1);
  if (!t) return null;
  const [m] = await db.select().from(s.messages).where(and(eq(s.messages.threadId, t.id), eq(s.messages.senderId, t.coachId))).orderBy(desc(s.messages.createdAt)).limit(1);
  if (!m) return null;
  const [coach] = await db.select({ name: s.user.name }).from(s.user).where(eq(s.user.id, t.coachId));
  return { text: m.text ?? "", at: m.createdAt.toISOString(), coachName: coach?.name ?? "Your coach" };
}

async function nutritionTotals(uid: string, date: string) {
  const [r] = await db.select({ kcal: sql<number>`coalesce(sum(${s.mealLogs.kcal}),0)::int`, protein: sql<number>`coalesce(sum(${s.mealLogs.proteinG}),0)::float` })
    .from(s.mealLogs).where(and(eq(s.mealLogs.clientId, uid), eq(s.mealLogs.date, date)));
  return r;
}

// ---------------- programme ----------------
export async function getProgramme(uid: string, today: string, weekParam?: number) {
  const act = await activeAssignment(uid);
  if (!act) return { programme: null };
  const { assignment, programme } = act;
  const currentWeek = Math.max(1, Math.min(programme.weeks, Math.floor(diffDays(today, assignment.startDate) / 7) + 1));
  const week = weekParam && weekParam >= 1 && weekParam <= programme.weeks ? weekParam : currentWeek;
  const all = await db.select().from(s.scheduledSessions).where(eq(s.scheduledSessions.assignmentId, assignment.id)).orderBy(asc(s.scheduledSessions.date));
  const weekSessions = all.filter((x) => x.weekNo === week);
  const { days, ex } = await dayInfo(weekSessions.map((x) => x.dayId));
  return {
    programme: { id: programme.id, name: programme.name, description: programme.description, weeks: programme.weeks, daysPerWeek: programme.daysPerWeek, sessionLength: programme.sessionLength },
    currentWeek, week,
    doneCount: all.filter((x) => x.status === "done").length, totalCount: all.length,
    weeksDone: Array.from({ length: programme.weeks }, (_, i) => all.filter((x) => x.weekNo === i + 1).every((x) => x.status === "done")),
    sessions: weekSessions.map((x) => {
      const d = parseISODate(x.date);
      return {
        id: x.id, date: x.date, dow: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][d.getUTCDay()], dom: d.getUTCDate(),
        title: days[x.dayId].title, focus: days[x.dayId].focus, status: x.date === today && x.status !== "done" ? "today" : displayStatus(x, today),
        ...summarise(x.dayId, ex, programme.sessionLength),
      };
    }),
  };
}

export async function getSession(uid: string, id: string, today: string) {
  const [x] = await db.select().from(s.scheduledSessions).where(and(eq(s.scheduledSessions.id, id), eq(s.scheduledSessions.clientId, uid)));
  if (!x) throw new HttpError(404, "Session not found.");
  const [day] = await db.select().from(s.programmeDays).where(eq(s.programmeDays.id, x.dayId));
  const act = await activeAssignment(uid);
  const items = await db.select({
    id: s.dayExercises.id, exerciseId: s.exercises.id, slug: s.exercises.slug, name: s.exercises.name, muscleGroup: s.exercises.muscleGroup,
    equipment: s.exercises.equipment, timed: s.exercises.timed, sets: s.dayExercises.sets, reps: s.dayExercises.reps, weightKg: s.dayExercises.weightKg,
    restSec: s.dayExercises.restSec, notes: s.dayExercises.notes, videoUrl: s.exercises.videoUrl,
  }).from(s.dayExercises).innerJoin(s.exercises, eq(s.exercises.id, s.dayExercises.exerciseId)).where(eq(s.dayExercises.dayId, x.dayId)).orderBy(asc(s.dayExercises.position));

  // Suggest the client's own last working weight when they have one.
  const ids = items.map((i) => i.exerciseId);
  const last = ids.length ? await db.select({ exerciseId: s.setLogs.exerciseId, weightKg: s.setLogs.weightKg, reps: s.setLogs.reps, at: s.setLogs.completedAt })
    .from(s.setLogs).innerJoin(s.workoutLogs, eq(s.workoutLogs.id, s.setLogs.workoutLogId))
    .where(and(eq(s.workoutLogs.clientId, uid), inArray(s.setLogs.exerciseId, ids))).orderBy(desc(s.setLogs.completedAt)).limit(400) : [];
  const lastBy: Record<string, number | null> = {};
  for (const l of last) if (!(l.exerciseId in lastBy)) lastBy[l.exerciseId] = l.weightKg;

  const log = x.status === "done" ? (await db.select().from(s.workoutLogs).where(eq(s.workoutLogs.scheduledSessionId, x.id)).limit(1))[0] : null;
  return {
    id: x.id, date: x.date, dateLabel: prettyDate(x.date).toUpperCase(), weekNo: x.weekNo, dayNo: day.dayIndex + 1, title: day.title, focus: day.focus,
    status: x.date === today && x.status !== "done" ? "today" : displayStatus(x, today),
    minutes: act?.programme.sessionLength ?? 45, setCount: items.reduce((n, i) => n + i.sets, 0),
    canMove: x.status !== "done",
    log: log ? { durationMin: log.durationMin, volumeKg: log.volumeKg, setsCount: log.setsCount } : null,
    exercises: items.map((i) => ({ ...i, lastWeightKg: lastBy[i.exerciseId] ?? null, suggestedKg: lastBy[i.exerciseId] ?? i.weightKg })),
  };
}

export async function moveSession(uid: string, id: string, date: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Pick a valid day.");
  if (date < addDays(today, -1)) throw new HttpError(400, "You can only move a session to today or later.");
  const [x] = await db.select().from(s.scheduledSessions).where(and(eq(s.scheduledSessions.id, id), eq(s.scheduledSessions.clientId, uid)));
  if (!x) throw new HttpError(404, "Session not found.");
  if (x.status === "done") throw new HttpError(400, "This session is already done.");
  const clash = await db.select().from(s.scheduledSessions).where(and(eq(s.scheduledSessions.clientId, uid), eq(s.scheduledSessions.date, date), eq(s.scheduledSessions.status, "planned")));
  // Swap with whatever is on the target day so nothing disappears.
  if (clash[0] && clash[0].id !== id) await db.update(s.scheduledSessions).set({ date: x.date }).where(eq(s.scheduledSessions.id, clash[0].id));
  await db.update(s.scheduledSessions).set({ date }).where(eq(s.scheduledSessions.id, id));
  return { ok: true, swappedWith: clash[0]?.id ?? null };
}

// ---------------- workouts ----------------
export interface WorkoutInput {
  sessionId?: string;
  title?: string;
  startedAt: string;
  feeling?: number;
  sets: { exerciseId: string; setNo: number; reps: number; weightKg: number | null }[];
}

export async function logWorkout(uid: string, w: WorkoutInput) {
  if (!Array.isArray(w.sets) || !w.sets.length) throw new HttpError(400, "Log at least one set to finish the workout.");
  let title = w.title ?? "Workout";
  let sessionId: string | null = null;
  if (w.sessionId) {
    const [x] = await db.select().from(s.scheduledSessions).where(and(eq(s.scheduledSessions.id, w.sessionId), eq(s.scheduledSessions.clientId, uid)));
    if (!x) throw new HttpError(404, "Session not found.");
    if (x.status === "done") throw new HttpError(409, "This session was already logged.");
    const [d] = await db.select().from(s.programmeDays).where(eq(s.programmeDays.id, x.dayId));
    title = d.title; sessionId = x.id;
  }
  const started = new Date(w.startedAt);
  const startedAt = isNaN(started.getTime()) ? new Date() : started;
  const completedAt = new Date();
  const durationMin = Math.max(1, Math.round((completedAt.getTime() - startedAt.getTime()) / 60000));
  const clean = w.sets.filter((x) => x.reps > 0 && x.reps < 10000).map((x) => ({ ...x, weightKg: x.weightKg && x.weightKg > 0 ? Math.min(x.weightKg, 500) : null }));
  const volume = clean.reduce((v, x) => v + (x.weightKg ?? 0) * x.reps, 0);

  return db.transaction(async (tx) => {
    const [log] = await tx.insert(s.workoutLogs).values({
      clientId: uid, scheduledSessionId: sessionId, title, startedAt, completedAt, durationMin, volumeKg: volume, setsCount: clean.length, feeling: w.feeling ?? null,
    }).returning();
    if (clean.length) await tx.insert(s.setLogs).values(clean.map((x) => ({ workoutLogId: log.id, exerciseId: x.exerciseId, setNo: x.setNo, reps: x.reps, weightKg: x.weightKg, completedAt })));
    if (sessionId) await tx.update(s.scheduledSessions).set({ status: "done" }).where(eq(s.scheduledSessions.id, sessionId));

    // PR detection: best set by estimated 1RM vs everything logged before.
    const exIds = [...new Set(clean.filter((x) => x.weightKg).map((x) => x.exerciseId))];
    const prs: { exerciseId: string; name: string; weightKg: number; reps: number; previousWeightKg: number | null }[] = [];
    if (exIds.length) {
      const prev = await tx.select({ exerciseId: s.setLogs.exerciseId, weightKg: s.setLogs.weightKg, reps: s.setLogs.reps })
        .from(s.setLogs).innerJoin(s.workoutLogs, eq(s.workoutLogs.id, s.setLogs.workoutLogId))
        .where(and(eq(s.workoutLogs.clientId, uid), inArray(s.setLogs.exerciseId, exIds), sql`${s.setLogs.workoutLogId} <> ${log.id}`));
      const names = Object.fromEntries((await tx.select({ id: s.exercises.id, name: s.exercises.name }).from(s.exercises).where(inArray(s.exercises.id, exIds))).map((e) => [e.id, e.name]));
      for (const id of exIds) {
        const mine = clean.filter((x) => x.exerciseId === id && x.weightKg);
        const top = mine.reduce((a, b) => (e1rm(b.weightKg!, b.reps) > e1rm(a.weightKg!, a.reps) ? b : a));
        const before = prev.filter((p) => p.exerciseId === id && p.weightKg);
        if (!before.length) continue; // first time is a baseline, not a PR
        const bestBefore = before.reduce((a, b) => (e1rm(b.weightKg!, b.reps) > e1rm(a.weightKg!, a.reps) ? b : a));
        if (e1rm(top.weightKg!, top.reps) > e1rm(bestBefore.weightKg!, bestBefore.reps) + 0.01) {
          await tx.insert(s.personalRecords).values({ clientId: uid, exerciseId: id, weightKg: top.weightKg!, reps: top.reps, e1rm: e1rm(top.weightKg!, top.reps), previousWeightKg: bestBefore.weightKg, workoutLogId: log.id, achievedAt: completedAt });
          prs.push({ exerciseId: id, name: names[id], weightKg: top.weightKg!, reps: top.reps, previousWeightKg: bestBefore.weightKg });
        }
      }
    }
    return { workoutId: log.id, title, durationMin, volumeKg: Math.round(volume), setsCount: clean.length, prs };
  });
}

export async function rateWorkout(uid: string, id: string, feeling: number) {
  await db.update(s.workoutLogs).set({ feeling: Math.max(1, Math.min(5, Math.round(feeling))) }).where(and(eq(s.workoutLogs.id, id), eq(s.workoutLogs.clientId, uid)));
  return { ok: true };
}

// ---------------- exercises ----------------
export async function listExercises(q?: string | null, muscle?: string | null) {
  const rows = await db.select({ id: s.exercises.id, slug: s.exercises.slug, name: s.exercises.name, muscleGroup: s.exercises.muscleGroup, equipment: s.exercises.equipment, level: s.exercises.level })
    .from(s.exercises).orderBy(asc(s.exercises.name));
  const needle = q?.trim().toLowerCase();
  return {
    total: rows.length,
    exercises: rows.filter((r) => (!muscle || muscle === "All" || r.muscleGroup === muscle) && (!needle || r.name.toLowerCase().includes(needle) || r.equipment.toLowerCase().includes(needle))),
  };
}

export async function getExercise(idOrSlug: string) {
  const [e] = await db.select().from(s.exercises).where(sql`${s.exercises.id} = ${idOrSlug} or ${s.exercises.slug} = ${idOrSlug}`);
  if (!e) throw new HttpError(404, "Exercise not found.");
  const alts = e.alternatives.length ? await db.select({ id: s.exercises.id, slug: s.exercises.slug, name: s.exercises.name, level: s.exercises.level, equipment: s.exercises.equipment })
    .from(s.exercises).where(inArray(s.exercises.slug, e.alternatives)) : [];
  return { ...e, alternatives: alts.map((a) => ({ ...a, tag: a.level === "Beginner" && e.level !== "Beginner" ? "Easier" : a.equipment === e.equipment ? "Similar" : `Uses ${a.equipment.toLowerCase()}` })) };
}

// ---------------- progress ----------------
export async function getProgress(uid: string, today: string) {
  const monday = startOfWeek(today);
  const from = addDays(monday, -7 * 7);
  const logs = await db.select().from(s.workoutLogs).where(and(eq(s.workoutLogs.clientId, uid), gte(s.workoutLogs.completedAt, new Date(from + "T00:00:00Z")))).orderBy(asc(s.workoutLogs.completedAt));
  const volume = Array.from({ length: 8 }, (_, i) => {
    const ws = addDays(from, i * 7);
    const we = addDays(ws, 7);
    const d = parseISODate(ws);
    return { weekStart: ws, label: `${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`, volumeKg: Math.round(logs.filter((l) => { const x = l.completedAt.toISOString().slice(0, 10); return x >= ws && x < we; }).reduce((v, l) => v + l.volumeKg, 0)) };
  });
  const thisWeek = volume[7].volumeKg, lastWeek = volume[6].volumeKg, weekBefore = volume[5].volumeKg;
  const weights = await db.select().from(s.bodyMetrics).where(eq(s.bodyMetrics.clientId, uid)).orderBy(asc(s.bodyMetrics.date));
  const prRows = await db.select({ exerciseId: s.personalRecords.exerciseId, name: s.exercises.name, weightKg: s.personalRecords.weightKg, reps: s.personalRecords.reps, e1rm: s.personalRecords.e1rm, previousWeightKg: s.personalRecords.previousWeightKg, achievedAt: s.personalRecords.achievedAt })
    .from(s.personalRecords).innerJoin(s.exercises, eq(s.exercises.id, s.personalRecords.exerciseId)).where(eq(s.personalRecords.clientId, uid)).orderBy(desc(s.personalRecords.achievedAt));
  const bestByEx = new Map<string, (typeof prRows)[number]>();
  for (const p of prRows) { const b = bestByEx.get(p.exerciseId); if (!b || p.e1rm > b.e1rm) bestByEx.set(p.exerciseId, p); }
  const prs = [...bestByEx.values()].sort((a, b) => b.e1rm - a.e1rm).slice(0, 6).map((p) => ({ ...p, gainKg: p.previousWeightKg != null ? Math.round((p.weightKg - p.previousWeightKg) * 10) / 10 : null, achievedAt: p.achievedAt.toISOString() }));

  // Month calendar
  const t = parseISODate(today);
  const monthStart = `${today.slice(0, 7)}-01`;
  const daysInMonth = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  const monthEnd = addDays(monthStart, daysInMonth - 1);
  const ms = await sessionsBetween(uid, monthStart, monthEnd);
  const calendar = Array.from({ length: daysInMonth }, (_, i) => {
    const date = addDays(monthStart, i);
    const x = ms.find((m) => m.date === date);
    return { date, day: i + 1, status: date > today ? (x ? "planned" : "future") : x ? (x.status === "done" ? "done" : displayStatus(x, today)) : "rest" };
  });
  const photos = await db.select().from(s.progressPhotos).where(eq(s.progressPhotos.clientId, uid)).orderBy(desc(s.progressPhotos.date)).limit(4);
  const latest = weights[weights.length - 1];
  return {
    volume, thisWeekKg: thisWeek, lastWeekKg: lastWeek, changePct: weekBefore ? Math.round(((lastWeek - weekBefore) / weekBefore) * 100) : null,
    bodyWeight: { points: weights.slice(-10).map((w) => ({ date: w.date, weightKg: w.weightKg })), latestKg: latest?.weightKg ?? null, changeKg: latest && weights[0] ? Math.round((latest.weightKg - weights[0].weightKg) * 10) / 10 : null },
    prs,
    calendar: { monthLabel: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][t.getUTCMonth()], firstWeekday: (parseISODate(monthStart).getUTCDay() + 6) % 7, days: calendar, doneCount: calendar.filter((c) => c.status === "done").length },
    photos: await Promise.all(photos.map(async (p) => ({ ...p, url: await signMedia(p.url) }))),
  };
}

export async function addBodyWeight(uid: string, weightKg: number, today: string) {
  if (!(weightKg > 30 && weightKg < 300)) throw new HttpError(400, "Enter your weight in kg.");
  const kg = Math.round(weightKg * 10) / 10;
  const [existing] = await db.select().from(s.bodyMetrics).where(and(eq(s.bodyMetrics.clientId, uid), eq(s.bodyMetrics.date, today)));
  if (existing) await db.update(s.bodyMetrics).set({ weightKg: kg }).where(eq(s.bodyMetrics.id, existing.id));
  else await db.insert(s.bodyMetrics).values({ clientId: uid, date: today, weightKg: kg });
  return { ok: true, weightKg: kg };
}
