import { and, asc, desc, eq, ilike, inArray, isNull, ne, sql } from "drizzle-orm";
import { addDays, diffDays, prettyDate } from "@stride/shared";
import { db } from "@/db";
import * as s from "@/db/schema";
import { HttpError } from "./http";
import { activeAssignment } from "./client";
import { signMedia } from "./media";

const MEALS = ["breakfast", "lunch", "snack", "dinner"] as const;
type Meal = (typeof MEALS)[number];

// ---------------- nutrition ----------------
export async function getNutrition(uid: string, date: string) {
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, uid));
  const rows = await db.select().from(s.mealLogs).where(and(eq(s.mealLogs.clientId, uid), eq(s.mealLogs.date, date))).orderBy(asc(s.mealLogs.createdAt));
  const sum = (k: "kcal" | "proteinG" | "carbsG" | "fatG", list = rows) => Math.round(list.reduce((n, r) => n + r[k], 0));
  return {
    date, dateLabel: prettyDate(date),
    targets: { calories: p?.calories ?? 2200, proteinG: p?.proteinG ?? 140, carbsG: p?.carbsG ?? 240, fatG: p?.fatG ?? 70 },
    totals: { calories: sum("kcal"), proteinG: sum("proteinG"), carbsG: sum("carbsG"), fatG: sum("fatG") },
    meals: MEALS.map((m) => {
      const items = rows.filter((r) => r.meal === m);
      return { meal: m, kcal: sum("kcal", items), items: items.map((r) => ({ id: r.id, name: r.name, servings: r.servings, kcal: r.kcal, proteinG: Math.round(r.proteinG), carbsG: Math.round(r.carbsG), fatG: Math.round(r.fatG) })) };
    }),
  };
}

export async function searchFoods(uid: string, q: string | null) {
  const foods = await db.select().from(s.foods).where(q ? ilike(s.foods.name, `%${q}%`) : undefined).orderBy(asc(s.foods.name)).limit(60);
  const recentRows = await db.select({ foodId: s.mealLogs.foodId }).from(s.mealLogs).where(and(eq(s.mealLogs.clientId, uid), sql`${s.mealLogs.foodId} is not null`)).orderBy(desc(s.mealLogs.createdAt)).limit(40);
  const recentIds = [...new Set(recentRows.map((r) => r.foodId!))].slice(0, 12);
  const recent = recentIds.length ? await db.select().from(s.foods).where(inArray(s.foods.id, recentIds)) : [];
  return { foods, recent: recentIds.map((id) => recent.find((f) => f.id === id)!).filter(Boolean) };
}

export async function addMeals(uid: string, b: { date: string; meal: Meal; items?: { foodId: string; servings: number }[]; quick?: { name: string; kcal: number; proteinG?: number; carbsG?: number; fatG?: number } }) {
  if (!MEALS.includes(b.meal)) throw new HttpError(400, "Pick a meal.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) throw new HttpError(400, "Invalid date.");
  const rows: (typeof s.mealLogs.$inferInsert)[] = [];
  if (b.items?.length) {
    const foods = await db.select().from(s.foods).where(inArray(s.foods.id, b.items.map((i) => i.foodId)));
    for (const i of b.items) {
      const f = foods.find((x) => x.id === i.foodId);
      const sv = Math.max(0.25, Math.min(10, Number(i.servings) || 1));
      if (f) rows.push({ clientId: uid, date: b.date, meal: b.meal, foodId: f.id, name: f.name, servings: sv, kcal: Math.round(f.kcal * sv), proteinG: f.proteinG * sv, carbsG: f.carbsG * sv, fatG: f.fatG * sv });
    }
  }
  if (b.quick) {
    const kcal = Math.round(Number(b.quick.kcal));
    if (!b.quick.name?.trim() || !(kcal > 0 && kcal < 5000)) throw new HttpError(400, "Enter a name and calories.");
    rows.push({ clientId: uid, date: b.date, meal: b.meal, name: b.quick.name.trim().slice(0, 80), servings: 1, kcal, proteinG: Number(b.quick.proteinG) || 0, carbsG: Number(b.quick.carbsG) || 0, fatG: Number(b.quick.fatG) || 0 });
  }
  if (!rows.length) throw new HttpError(400, "Choose at least one food.");
  await db.insert(s.mealLogs).values(rows);
  return { added: rows.length };
}

export async function deleteMeal(uid: string, id: string) {
  await db.delete(s.mealLogs).where(and(eq(s.mealLogs.id, id), eq(s.mealLogs.clientId, uid)));
  return { ok: true };
}

// ---------------- chat ----------------
async function threadFor(uid: string) {
  const [t] = await db.select().from(s.threads).where(eq(s.threads.clientId, uid)).limit(1);
  if (t) return t;
  const [coach] = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.role, "coach")).limit(1);
  if (!coach) throw new HttpError(404, "No coach is available yet.");
  return (await db.insert(s.threads).values({ clientId: uid, coachId: coach.id }).returning())[0];
}

export async function threadMessages(threadId: string, viewerId: string) {
  const msgs = await db.select().from(s.messages).where(eq(s.messages.threadId, threadId)).orderBy(asc(s.messages.createdAt));
  const fcIds = msgs.map((m) => m.formCheckId).filter(Boolean) as string[];
  const fcs = fcIds.length ? await db.select({ id: s.formChecks.id, status: s.formChecks.status, videoUrl: s.formChecks.videoUrl, name: s.exercises.name })
    .from(s.formChecks).innerJoin(s.exercises, eq(s.exercises.id, s.formChecks.exerciseId)).where(inArray(s.formChecks.id, fcIds)) : [];
  await db.update(s.messages).set({ readAt: new Date() }).where(and(eq(s.messages.threadId, threadId), ne(s.messages.senderId, viewerId), isNull(s.messages.readAt)));
  return Promise.all(msgs.map(async (m) => {
    const fc = m.formCheckId ? fcs.find((f) => f.id === m.formCheckId) ?? null : null;
    return {
      id: m.id, mine: m.senderId === viewerId, text: m.text, mediaUrl: await signMedia(m.mediaUrl), mediaType: m.mediaType, createdAt: m.createdAt.toISOString(),
      formCheck: fc ? { ...fc, videoUrl: await signMedia(fc.videoUrl) } : null,
    };
  }));
}

export async function getClientThread(uid: string) {
  const t = await threadFor(uid);
  const [coach] = await db.select({ id: s.user.id, name: s.user.name }).from(s.user).where(eq(s.user.id, t.coachId));
  const due = await currentCheckin(uid);
  return { threadId: t.id, coach, checkinDue: due ? !due.submittedAt : false, messages: await threadMessages(t.id, uid) };
}

export async function sendMessage(threadId: string, senderId: string, text?: string, mediaUrl?: string, mediaType?: string) {
  const clean = text?.trim().slice(0, 2000);
  if (!clean && !mediaUrl) throw new HttpError(400, "Type a message first.");
  const [m] = await db.insert(s.messages).values({ threadId, senderId, text: clean || null, mediaUrl: mediaUrl ?? null, mediaType: mediaType ?? null }).returning();
  return { id: m.id };
}

export async function clientSend(uid: string, b: { text?: string; mediaUrl?: string; mediaType?: string }) {
  const t = await threadFor(uid);
  return sendMessage(t.id, uid, b.text, b.mediaUrl, b.mediaType);
}

// ---------------- check-ins ----------------
async function currentCheckin(uid: string) {
  const act = await activeAssignment(uid);
  if (!act) return null;
  const rows = await db.select().from(s.checkins).where(eq(s.checkins.clientId, uid)).orderBy(desc(s.checkins.weekNo));
  return rows.find((r) => !r.submittedAt) ?? null;
}

export async function getCheckins(uid: string, today: string) {
  const act = await activeAssignment(uid);
  let rows = await db.select().from(s.checkins).where(eq(s.checkins.clientId, uid)).orderBy(desc(s.checkins.weekNo));
  // Make sure this week's check-in exists, due on the client's check-in day.
  if (act) {
    const weekNo = Math.max(1, Math.floor(diffDays(today, act.assignment.startDate) / 7) + 1);
    if (!rows.some((r) => r.weekNo === weekNo)) {
      const due = addDays(act.assignment.startDate, weekNo * 7 - 1);
      await db.insert(s.checkins).values({ clientId: uid, weekNo, dueDate: due });
      rows = await db.select().from(s.checkins).where(eq(s.checkins.clientId, uid)).orderBy(desc(s.checkins.weekNo));
    }
  }
  const open = rows.find((r) => !r.submittedAt) ?? null;
  const [lastWeight] = await db.select().from(s.bodyMetrics).where(eq(s.bodyMetrics.clientId, uid)).orderBy(desc(s.bodyMetrics.date)).limit(1);
  return {
    current: open ? { id: open.id, weekNo: open.weekNo, dueDate: open.dueDate, dueLabel: prettyDate(open.dueDate), overdue: open.dueDate < today } : null,
    lastWeightKg: lastWeight?.weightKg ?? null,
    history: rows.filter((r) => r.submittedAt).map((r) => ({ id: r.id, weekNo: r.weekNo, submittedAt: r.submittedAt!.toISOString(), weightKg: r.weightKg, energy: r.energy, sleep: r.sleep, soreness: r.soreness, notes: r.notes, coachReply: r.coachReply })),
  };
}

export async function submitCheckin(uid: string, id: string, b: { weightKg?: number; energy?: number; sleep?: string; soreness?: string; notes?: string; photos?: string[] }, today: string) {
  const [c] = await db.select().from(s.checkins).where(and(eq(s.checkins.id, id), eq(s.checkins.clientId, uid)));
  if (!c) throw new HttpError(404, "Check-in not found.");
  if (c.submittedAt) throw new HttpError(409, "This check-in was already sent.");
  const w = Number(b.weightKg);
  if (!(w > 30 && w < 300)) throw new HttpError(400, "Enter your weight in kg.");
  if (!b.energy || b.energy < 1 || b.energy > 5) throw new HttpError(400, "Rate your energy from 1 to 5.");
  await db.update(s.checkins).set({ submittedAt: new Date(), weightKg: Math.round(w * 10) / 10, energy: b.energy, sleep: b.sleep ?? null, soreness: b.soreness ?? null, notes: b.notes?.slice(0, 1000) ?? null, photos: (b.photos ?? []).slice(0, 3) }).where(eq(s.checkins.id, id));
  const [existing] = await db.select().from(s.bodyMetrics).where(and(eq(s.bodyMetrics.clientId, uid), eq(s.bodyMetrics.date, today)));
  if (existing) await db.update(s.bodyMetrics).set({ weightKg: Math.round(w * 10) / 10 }).where(eq(s.bodyMetrics.id, existing.id));
  else await db.insert(s.bodyMetrics).values({ clientId: uid, date: today, weightKg: Math.round(w * 10) / 10 });
  for (const [i, url] of (b.photos ?? []).slice(0, 3).entries()) await db.insert(s.progressPhotos).values({ clientId: uid, date: today, label: ["Front", "Side", "Back"][i] ?? "Photo", url });
  const t = await threadFor(uid);
  await sendMessage(t.id, uid, `Week ${c.weekNo} check-in sent: ${w} kg, energy ${b.energy}/5${b.sleep ? `, sleep ${b.sleep}` : ""}.`);
  return { ok: true };
}

// ---------------- form checks ----------------
const FC_ORDER: Record<string, number> = { submitted: 0, in_review: 1, feedback_ready: 2 };
export async function getFormChecks(uid: string) {
  const rows = await db.select({ id: s.formChecks.id, exercise: s.exercises.name, exerciseId: s.exercises.id, videoUrl: s.formChecks.videoUrl, question: s.formChecks.question, status: s.formChecks.status, coachFeedback: s.formChecks.coachFeedback, createdAt: s.formChecks.createdAt })
    .from(s.formChecks).innerJoin(s.exercises, eq(s.exercises.id, s.formChecks.exerciseId)).where(eq(s.formChecks.clientId, uid)).orderBy(desc(s.formChecks.createdAt));
  const act = await activeAssignment(uid);
  let options: { id: string; name: string }[] = [];
  if (act) {
    options = await db.selectDistinct({ id: s.exercises.id, name: s.exercises.name }).from(s.dayExercises)
      .innerJoin(s.programmeDays, eq(s.programmeDays.id, s.dayExercises.dayId))
      .innerJoin(s.programmeWeeks, eq(s.programmeWeeks.id, s.programmeDays.weekId))
      .innerJoin(s.exercises, eq(s.exercises.id, s.dayExercises.exerciseId))
      .where(and(eq(s.programmeWeeks.programmeId, act.programme.id), eq(s.programmeWeeks.weekNo, 1)));
    options.sort((a, b) => a.name.localeCompare(b.name));
  }
  return { formChecks: await Promise.all(rows.map(async (r) => ({ ...r, videoUrl: await signMedia(r.videoUrl), step: FC_ORDER[r.status] ?? 0, createdAt: r.createdAt.toISOString() }))), exercises: options };
}

export async function createFormCheck(uid: string, b: { exerciseId: string; question: string; videoUrl?: string }) {
  if (!b.exerciseId) throw new HttpError(400, "Pick the exercise.");
  if (!b.question?.trim()) throw new HttpError(400, "Tell your coach what to look at.");
  if (!b.videoUrl) throw new HttpError(400, "Add a video of your set.");
  const [ex] = await db.select({ name: s.exercises.name }).from(s.exercises).where(eq(s.exercises.id, b.exerciseId));
  if (!ex) throw new HttpError(404, "Exercise not found.");
  const [fc] = await db.insert(s.formChecks).values({ clientId: uid, exerciseId: b.exerciseId, question: b.question.trim().slice(0, 500), videoUrl: b.videoUrl }).returning();
  const t = await threadFor(uid);
  await db.insert(s.messages).values({ threadId: t.id, senderId: uid, text: `Form check: ${ex.name}`, formCheckId: fc.id });
  return { id: fc.id };
}

// ---------------- plans & profile ----------------
export async function getPlans(uid: string) {
  const [u] = await db.select({ plan: s.user.plan }).from(s.user).where(eq(s.user.id, uid));
  const plans = await db.select().from(s.plans).orderBy(asc(s.plans.sort));
  return { current: u?.plan ?? "free", plans };
}

export async function selectPlan(uid: string, slug: string) {
  const [p] = await db.select().from(s.plans).where(eq(s.plans.slug, slug));
  if (!p) throw new HttpError(404, "Plan not found.");
  await db.update(s.user).set({ plan: slug }).where(eq(s.user.id, uid));
  return { ok: true, plan: slug };
}

export async function updateProfile(uid: string, b: { notifications?: { workouts: boolean; checkins: boolean; messages: boolean }; reminderTime?: string }) {
  const patch: Partial<typeof s.profiles.$inferInsert> = {};
  if (b.notifications) patch.notifications = { workouts: !!b.notifications.workouts, checkins: !!b.notifications.checkins, messages: !!b.notifications.messages };
  if (b.reminderTime && /^\d{2}:\d{2}$/.test(b.reminderTime)) patch.reminderTime = b.reminderTime;
  if (Object.keys(patch).length) await db.update(s.profiles).set(patch).where(eq(s.profiles.userId, uid));
  return { ok: true };
}

export async function unreadCount(uid: string) {
  const [t] = await db.select().from(s.threads).where(eq(s.threads.clientId, uid)).limit(1);
  if (!t) return 0;
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(s.messages).where(and(eq(s.messages.threadId, t.id), ne(s.messages.senderId, uid), isNull(s.messages.readAt)));
  return r.n;
}
