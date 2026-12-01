import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte, ne, sql } from "drizzle-orm";
import { addDays, diffDays, startOfWeek, WEEKDAY_SHORT } from "@stride/shared";
import { db } from "@/db";
import * as s from "@/db/schema";
import { HttpError } from "./http";
import { assignProgramme } from "./programme";
import { sendMessage, threadMessages } from "./client2";
import { signMedia } from "./media";

type ClientRow = typeof s.user.$inferSelect;

async function myClients(coachId: string): Promise<ClientRow[]> {
  return db.select().from(s.user).where(and(eq(s.user.coachId, coachId), eq(s.user.role, "client"))).orderBy(asc(s.user.name));
}

async function ensureClient(coachId: string, clientId: string) {
  const [c] = await db.select().from(s.user).where(and(eq(s.user.id, clientId), eq(s.user.coachId, coachId)));
  if (!c) throw new HttpError(404, "Client not found.");
  return c;
}

/** Status, adherence and programme for every client, in one pass. */
async function clientSummaries(coachId: string, today: string) {
  const clients = await myClients(coachId);
  if (!clients.length) return [];
  const ids = clients.map((c) => c.id);
  const asg = await db.select({ clientId: s.assignments.clientId, startDate: s.assignments.startDate, programmeId: s.programmes.id, name: s.programmes.name, weeks: s.programmes.weeks })
    .from(s.assignments).innerJoin(s.programmes, eq(s.programmes.id, s.assignments.programmeId)).where(and(inArray(s.assignments.clientId, ids), eq(s.assignments.active, true)));
  const sess = await db.select({ clientId: s.scheduledSessions.clientId, date: s.scheduledSessions.date, status: s.scheduledSessions.status })
    .from(s.scheduledSessions).where(and(inArray(s.scheduledSessions.clientId, ids), lte(s.scheduledSessions.date, today)));
  const lastLogs = await db.select({ clientId: s.workoutLogs.clientId, last: sql<Date>`max(${s.workoutLogs.completedAt})` }).from(s.workoutLogs).where(inArray(s.workoutLogs.clientId, ids)).groupBy(s.workoutLogs.clientId);
  const cks = await db.select().from(s.checkins).where(inArray(s.checkins.clientId, ids));
  const fcs = await db.select({ clientId: s.formChecks.clientId }).from(s.formChecks).where(and(inArray(s.formChecks.clientId, ids), ne(s.formChecks.status, "feedback_ready")));
  return clients.map((c) => {
    const a = asg.find((x) => x.clientId === c.id);
    const mine = sess.filter((x) => x.clientId === c.id && x.date < today);
    const done = mine.filter((x) => x.status === "done").length;
    const missedRecent = mine.filter((x) => x.status !== "done" && x.date >= addDays(today, -7) && x.date < addDays(today, -1)).length;
    const adherence = mine.length ? Math.round((done / mine.length) * 100) : 100;
    const ck = cks.filter((x) => x.clientId === c.id);
    const overdue = ck.find((x) => !x.submittedAt && x.dueDate < today);
    const dueNow = ck.find((x) => !x.submittedAt && x.dueDate >= today && x.dueDate <= addDays(today, 2));
    const needsReply = ck.find((x) => x.submittedAt && !x.coachReply);
    const last = lastLogs.find((l) => l.clientId === c.id)?.last;
    const isNew = diffDays(today, c.createdAt.toISOString().slice(0, 10)) <= 7;
    let status: { label: string; kind: "teal" | "red" | "orange" | "sky" } = { label: "On track", kind: "teal" };
    if (missedRecent >= 2) status = { label: "Missed sessions", kind: "red" };
    else if (overdue) status = { label: "Check-in overdue", kind: "orange" };
    else if (fcs.some((f) => f.clientId === c.id)) status = { label: "Form check waiting", kind: "sky" };
    else if (needsReply) status = { label: "Reply to check-in", kind: "orange" };
    else if (isNew) status = { label: "New client", kind: "sky" };
    return {
      id: c.id, name: c.name, email: c.email, plan: c.plan,
      programme: a ? { id: a.programmeId, name: a.name, weeks: a.weeks, week: Math.min(a.weeks, Math.floor(diffDays(today, a.startDate) / 7) + 1) } : null,
      adherence, sessionsDone: done, missedRecent,
      lastWorkout: last ? new Date(last).toISOString() : null,
      checkin: overdue ? "Overdue" : needsReply ? "Needs reply" : dueNow ? `Due ${dueNow.dueDate}` : "Up to date",
      status, needsAttention: status.kind !== "teal" || !!needsReply,
    };
  });
}

// ---------------- overview ----------------
export async function overview(coachId: string, today: string) {
  const list = await clientSummaries(coachId, today);
  const ids = list.map((c) => c.id);
  const monday = startOfWeek(today);
  const week = ids.length ? await db.select({ date: s.scheduledSessions.date, status: s.scheduledSessions.status }).from(s.scheduledSessions)
    .where(and(inArray(s.scheduledSessions.clientId, ids), gte(s.scheduledSessions.date, monday), lte(s.scheduledSessions.date, addDays(monday, 6)))) : [];
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    const x = week.filter((w) => w.date === d);
    return { label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], done: x.filter((w) => w.status === "done").length, planned: x.length, isToday: d === today };
  });
  const pendingCheckins = ids.length ? await db.select({ id: s.checkins.id, clientId: s.checkins.clientId, name: s.user.name, weekNo: s.checkins.weekNo, weightKg: s.checkins.weightKg, energy: s.checkins.energy, submittedAt: s.checkins.submittedAt, coachReply: s.checkins.coachReply })
    .from(s.checkins).innerJoin(s.user, eq(s.user.id, s.checkins.clientId)).where(and(inArray(s.checkins.clientId, ids), isNotNull(s.checkins.submittedAt))).orderBy(desc(s.checkins.submittedAt)).limit(6) : [];
  const overdueCount = list.filter((c) => c.checkin === "Overdue").length;
  const needReply = (ids.length ? await db.select({ n: sql<number>`count(*)::int` }).from(s.checkins).where(and(inArray(s.checkins.clientId, ids), isNotNull(s.checkins.submittedAt), isNull(s.checkins.coachReply))) : [{ n: 0 }])[0].n;
  const fcWaiting = (ids.length ? await db.select({ n: sql<number>`count(*)::int` }).from(s.formChecks).where(and(inArray(s.formChecks.clientId, ids), ne(s.formChecks.status, "feedback_ready"))) : [{ n: 0 }])[0].n;
  const newThisMonth = list.filter((c) => c.status.label === "New client").length;
  return {
    kpis: {
      activeClients: list.length, newThisMonth,
      checkinsToReview: needReply + overdueCount, overdue: overdueCount,
      formChecksWaiting: fcWaiting,
      sessionsDone: byDay.reduce((n, d) => n + d.done, 0), sessionsPlanned: byDay.reduce((n, d) => n + d.planned, 0),
    },
    attention: list.filter((c) => c.needsAttention).slice(0, 6).map((c) => ({ id: c.id, name: c.name, status: c.status, detail: c.missedRecent >= 2 ? `Missed ${c.missedRecent} sessions this week` : c.checkin === "Overdue" ? "Weekly check-in is overdue" : c.checkin === "Needs reply" ? "Check-in waiting for your reply" : c.status.label })),
    byDay,
    latestCheckins: pendingCheckins.map((c) => ({ ...c, submittedAt: c.submittedAt!.toISOString(), replied: !!c.coachReply })),
  };
}

export async function clients(coachId: string, today: string) {
  return { clients: await clientSummaries(coachId, today) };
}

// ---------------- client detail ----------------
export async function clientDetail(coachId: string, clientId: string, today: string) {
  const c = await ensureClient(coachId, clientId);
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, clientId));
  const summary = (await clientSummaries(coachId, today)).find((x) => x.id === clientId)!;
  const logs = await db.select().from(s.workoutLogs).where(eq(s.workoutLogs.clientId, clientId)).orderBy(desc(s.workoutLogs.completedAt)).limit(8);
  const weights = await db.select().from(s.bodyMetrics).where(eq(s.bodyMetrics.clientId, clientId)).orderBy(asc(s.bodyMetrics.date));
  const prs = await db.select({ name: s.exercises.name, weightKg: s.personalRecords.weightKg, reps: s.personalRecords.reps, e1rm: s.personalRecords.e1rm, at: s.personalRecords.achievedAt })
    .from(s.personalRecords).innerJoin(s.exercises, eq(s.exercises.id, s.personalRecords.exerciseId)).where(eq(s.personalRecords.clientId, clientId)).orderBy(desc(s.personalRecords.achievedAt)).limit(6);
  const cks = await db.select().from(s.checkins).where(and(eq(s.checkins.clientId, clientId), isNotNull(s.checkins.submittedAt))).orderBy(desc(s.checkins.weekNo));
  const upcoming = await db.select({ id: s.scheduledSessions.id, date: s.scheduledSessions.date, status: s.scheduledSessions.status, title: s.programmeDays.title })
    .from(s.scheduledSessions).innerJoin(s.programmeDays, eq(s.programmeDays.id, s.scheduledSessions.dayId))
    .where(and(eq(s.scheduledSessions.clientId, clientId), gte(s.scheduledSessions.date, addDays(today, -7)), lte(s.scheduledSessions.date, addDays(today, 7)))).orderBy(asc(s.scheduledSessions.date));
  const programmes = await db.select({ id: s.programmes.id, name: s.programmes.name }).from(s.programmes).orderBy(asc(s.programmes.name));
  return {
    client: { id: c.id, name: c.name, email: c.email, plan: c.plan, joined: c.createdAt.toISOString() },
    profile: p ?? null, summary,
    workouts: logs.map((l) => ({ id: l.id, title: l.title, date: l.completedAt.toISOString(), durationMin: l.durationMin, volumeKg: Math.round(l.volumeKg), setsCount: l.setsCount, feeling: l.feeling })),
    weights: weights.map((w) => ({ date: w.date, weightKg: w.weightKg })),
    prs: prs.map((x) => ({ ...x, at: x.at.toISOString() })),
    checkins: cks.map((x) => ({ id: x.id, weekNo: x.weekNo, weightKg: x.weightKg, energy: x.energy, sleep: x.sleep, soreness: x.soreness, notes: x.notes, coachReply: x.coachReply, submittedAt: x.submittedAt!.toISOString() })),
    schedule: upcoming.map((u) => ({ ...u, label: `${WEEKDAY_SHORT[(new Date(u.date + "T00:00:00Z").getUTCDay() + 6) % 7]} ${u.date.slice(8)}`, status: u.status === "done" ? "done" : u.date < addDays(today, -1) ? "missed" : u.date === today ? "today" : "planned" })),
    programmes,
  };
}

export async function assignToClient(coachId: string, clientId: string, programmeId: string, today: string) {
  await ensureClient(coachId, clientId);
  const [p] = await db.select().from(s.programmes).where(eq(s.programmes.id, programmeId));
  if (!p) throw new HttpError(404, "Programme not found.");
  // Remove future planned sessions of the old programme, keep history.
  await db.delete(s.scheduledSessions).where(and(eq(s.scheduledSessions.clientId, clientId), eq(s.scheduledSessions.status, "planned"), gte(s.scheduledSessions.date, today)));
  await assignProgramme(db, clientId, programmeId, today, false);
  return { ok: true };
}

// ---------------- check-ins ----------------
export async function checkinInbox(coachId: string) {
  const ids = (await myClients(coachId)).map((c) => c.id);
  if (!ids.length) return { pending: [], replied: [] };
  const rows = await db.select({ id: s.checkins.id, clientId: s.checkins.clientId, name: s.user.name, weekNo: s.checkins.weekNo, weightKg: s.checkins.weightKg, energy: s.checkins.energy, sleep: s.checkins.sleep, soreness: s.checkins.soreness, notes: s.checkins.notes, photos: s.checkins.photos, coachReply: s.checkins.coachReply, submittedAt: s.checkins.submittedAt })
    .from(s.checkins).innerJoin(s.user, eq(s.user.id, s.checkins.clientId)).where(and(inArray(s.checkins.clientId, ids), isNotNull(s.checkins.submittedAt))).orderBy(desc(s.checkins.submittedAt)).limit(40);
  const map = async (r: (typeof rows)[number]) => ({ ...r, photos: (await Promise.all((r.photos ?? []).map(signMedia))).filter(Boolean) as string[], submittedAt: r.submittedAt!.toISOString() });
  return { pending: await Promise.all(rows.filter((r) => !r.coachReply).map(map)), replied: await Promise.all(rows.filter((r) => r.coachReply).slice(0, 12).map(map)) };
}

export async function replyCheckin(coachId: string, id: string, reply: string) {
  const text = reply?.trim();
  if (!text) throw new HttpError(400, "Write a reply first.");
  const [c] = await db.select().from(s.checkins).where(eq(s.checkins.id, id));
  if (!c) throw new HttpError(404, "Check-in not found.");
  await ensureClient(coachId, c.clientId);
  await db.update(s.checkins).set({ coachReply: text.slice(0, 2000), repliedAt: new Date() }).where(eq(s.checkins.id, id));
  const [t] = await db.select().from(s.threads).where(and(eq(s.threads.clientId, c.clientId), eq(s.threads.coachId, coachId)));
  if (t) await sendMessage(t.id, coachId, `Week ${c.weekNo} check-in: ${text}`);
  return { ok: true };
}

// ---------------- form checks ----------------
export async function formCheckQueue(coachId: string) {
  const ids = (await myClients(coachId)).map((c) => c.id);
  if (!ids.length) return { queue: [], done: [] };
  const rows = await db.select({ id: s.formChecks.id, clientId: s.formChecks.clientId, name: s.user.name, exercise: s.exercises.name, videoUrl: s.formChecks.videoUrl, question: s.formChecks.question, status: s.formChecks.status, coachFeedback: s.formChecks.coachFeedback, notes: s.formChecks.notes, createdAt: s.formChecks.createdAt })
    .from(s.formChecks).innerJoin(s.user, eq(s.user.id, s.formChecks.clientId)).innerJoin(s.exercises, eq(s.exercises.id, s.formChecks.exerciseId))
    .where(inArray(s.formChecks.clientId, ids)).orderBy(desc(s.formChecks.createdAt)).limit(40);
  const map = async (r: (typeof rows)[number]) => ({ ...r, videoUrl: await signMedia(r.videoUrl), createdAt: r.createdAt.toISOString() });
  return { queue: await Promise.all(rows.filter((r) => r.status !== "feedback_ready").map(map)), done: await Promise.all(rows.filter((r) => r.status === "feedback_ready").slice(0, 10).map(map)) };
}

export async function reviewFormCheck(coachId: string, id: string, b: { action: "open" | "feedback"; feedback?: string; notes?: { at: string; text: string }[] }) {
  const [f] = await db.select().from(s.formChecks).where(eq(s.formChecks.id, id));
  if (!f) throw new HttpError(404, "Form check not found.");
  await ensureClient(coachId, f.clientId);
  if (b.action === "open") {
    if (f.status === "submitted") await db.update(s.formChecks).set({ status: "in_review" }).where(eq(s.formChecks.id, id));
    return { ok: true };
  }
  const text = b.feedback?.trim();
  if (!text) throw new HttpError(400, "Write your feedback first.");
  await db.update(s.formChecks).set({ status: "feedback_ready", coachFeedback: text.slice(0, 3000), notes: (b.notes ?? []).slice(0, 10), reviewedAt: new Date() }).where(eq(s.formChecks.id, id));
  const [ex] = await db.select({ name: s.exercises.name }).from(s.exercises).where(eq(s.exercises.id, f.exerciseId));
  const [t] = await db.select().from(s.threads).where(and(eq(s.threads.clientId, f.clientId), eq(s.threads.coachId, coachId)));
  if (t) await sendMessage(t.id, coachId, `Feedback on your ${ex?.name ?? "form check"}: ${text}`);
  return { ok: true };
}

// ---------------- messages ----------------
export async function threadList(coachId: string) {
  const rows = await db.select({ id: s.threads.id, clientId: s.threads.clientId, name: s.user.name }).from(s.threads).innerJoin(s.user, eq(s.user.id, s.threads.clientId)).where(eq(s.threads.coachId, coachId));
  if (!rows.length) return { threads: [] };
  const last = await db.execute(sql`select distinct on (thread_id) thread_id, text, form_check_id, media_url, created_at, sender_id from messages where thread_id in (${sql.join(rows.map((r) => sql`${r.id}`), sql`, `)}) order by thread_id, created_at desc`);
  const unread = await db.select({ threadId: s.messages.threadId, n: sql<number>`count(*)::int` }).from(s.messages)
    .where(and(inArray(s.messages.threadId, rows.map((r) => r.id)), ne(s.messages.senderId, coachId), isNull(s.messages.readAt))).groupBy(s.messages.threadId);
  const lastBy = new Map((last.rows as { thread_id: string; text: string | null; form_check_id: string | null; media_url: string | null; created_at: string; sender_id: string }[]).map((r) => [r.thread_id, r]));
  return {
    threads: rows.map((r) => {
      const l = lastBy.get(r.id);
      return { id: r.id, clientId: r.clientId, name: r.name, last: l ? (l.text ?? (l.media_url ? "Photo" : "Form check")) : "No messages yet", lastAt: l ? new Date(l.created_at).toISOString() : null, mine: l?.sender_id === coachId, unread: unread.find((u) => u.threadId === r.id)?.n ?? 0 };
    }).sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "")),
  };
}

export async function coachThread(coachId: string, threadId: string) {
  const [t] = await db.select().from(s.threads).where(and(eq(s.threads.id, threadId), eq(s.threads.coachId, coachId)));
  if (!t) throw new HttpError(404, "Conversation not found.");
  const [c] = await db.select({ id: s.user.id, name: s.user.name }).from(s.user).where(eq(s.user.id, t.clientId));
  return { id: t.id, client: c, messages: await threadMessages(t.id, coachId) };
}

export async function coachSend(coachId: string, threadId: string, text: string) {
  const [t] = await db.select().from(s.threads).where(and(eq(s.threads.id, threadId), eq(s.threads.coachId, coachId)));
  if (!t) throw new HttpError(404, "Conversation not found.");
  return sendMessage(t.id, coachId, text);
}

// ---------------- programmes ----------------
export async function programmeList(coachId: string) {
  const rows = await db.select().from(s.programmes).orderBy(asc(s.programmes.name));
  const counts = await db.select({ programmeId: s.assignments.programmeId, n: sql<number>`count(*)::int` }).from(s.assignments)
    .innerJoin(s.user, eq(s.user.id, s.assignments.clientId)).where(and(eq(s.assignments.active, true), eq(s.user.coachId, coachId))).groupBy(s.assignments.programmeId);
  return { programmes: rows.map((p) => ({ id: p.id, name: p.name, description: p.description, goal: p.goal, equipment: p.equipment, level: p.level, weeks: p.weeks, daysPerWeek: p.daysPerWeek, sessionLength: p.sessionLength, clients: counts.find((c) => c.programmeId === p.id)?.n ?? 0 })) };
}

export async function programmeWeek(programmeId: string, weekNo: number) {
  const [p] = await db.select().from(s.programmes).where(eq(s.programmes.id, programmeId));
  if (!p) throw new HttpError(404, "Programme not found.");
  const wk = Math.max(1, Math.min(p.weeks, weekNo || 1));
  const [w] = await db.select().from(s.programmeWeeks).where(and(eq(s.programmeWeeks.programmeId, programmeId), eq(s.programmeWeeks.weekNo, wk)));
  const days = w ? await db.select().from(s.programmeDays).where(eq(s.programmeDays.weekId, w.id)).orderBy(asc(s.programmeDays.dayIndex)) : [];
  const ex = days.length ? await db.select({ id: s.dayExercises.id, dayId: s.dayExercises.dayId, position: s.dayExercises.position, sets: s.dayExercises.sets, reps: s.dayExercises.reps, weightKg: s.dayExercises.weightKg, restSec: s.dayExercises.restSec, exerciseId: s.exercises.id, name: s.exercises.name, timed: s.exercises.timed })
    .from(s.dayExercises).innerJoin(s.exercises, eq(s.exercises.id, s.dayExercises.exerciseId)).where(inArray(s.dayExercises.dayId, days.map((d) => d.id))).orderBy(asc(s.dayExercises.position)) : [];
  const assigned = await db.select({ id: s.user.id, name: s.user.name }).from(s.assignments).innerJoin(s.user, eq(s.user.id, s.assignments.clientId)).where(and(eq(s.assignments.programmeId, programmeId), eq(s.assignments.active, true)));
  return {
    programme: { id: p.id, name: p.name, weeks: p.weeks, daysPerWeek: p.daysPerWeek, sessionLength: p.sessionLength, description: p.description },
    week: wk, assigned,
    days: days.map((d) => ({ id: d.id, dayIndex: d.dayIndex, title: d.title, focus: d.focus, exercises: ex.filter((e) => e.dayId === d.id) })),
  };
}

export async function updateDayExercise(id: string, b: { sets?: number; reps?: number; weightKg?: number | null; restSec?: number; move?: -1 | 1 }) {
  const [row] = await db.select().from(s.dayExercises).where(eq(s.dayExercises.id, id));
  if (!row) throw new HttpError(404, "Exercise not found.");
  if (b.move) {
    const siblings = await db.select().from(s.dayExercises).where(eq(s.dayExercises.dayId, row.dayId)).orderBy(asc(s.dayExercises.position));
    const i = siblings.findIndex((x) => x.id === id), j = i + b.move;
    if (j >= 0 && j < siblings.length) {
      await db.update(s.dayExercises).set({ position: siblings[j].position }).where(eq(s.dayExercises.id, id));
      await db.update(s.dayExercises).set({ position: row.position }).where(eq(s.dayExercises.id, siblings[j].id));
    }
    return { ok: true };
  }
  const patch: Partial<typeof s.dayExercises.$inferInsert> = {};
  if (b.sets != null) patch.sets = Math.max(1, Math.min(10, Math.round(b.sets)));
  if (b.reps != null) patch.reps = Math.max(1, Math.min(3600, Math.round(b.reps)));
  if (b.weightKg !== undefined) patch.weightKg = b.weightKg == null || b.weightKg <= 0 ? null : Math.min(500, b.weightKg);
  if (b.restSec != null) patch.restSec = Math.max(0, Math.min(600, Math.round(b.restSec)));
  await db.update(s.dayExercises).set(patch).where(eq(s.dayExercises.id, id));
  return { ok: true };
}

export async function addDayExercise(dayId: string, exerciseId: string) {
  const [d] = await db.select().from(s.programmeDays).where(eq(s.programmeDays.id, dayId));
  if (!d) throw new HttpError(404, "Day not found.");
  const [ex] = await db.select().from(s.exercises).where(eq(s.exercises.id, exerciseId));
  if (!ex) throw new HttpError(404, "Exercise not found.");
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.dayExercises.position}), -1)::int` }).from(s.dayExercises).where(eq(s.dayExercises.dayId, dayId));
  await db.insert(s.dayExercises).values({ dayId, exerciseId, position: max + 1, sets: 3, reps: ex.timed ? 45 : 10, weightKg: null, restSec: 60 });
  return { ok: true };
}

export async function removeDayExercise(id: string) {
  await db.delete(s.dayExercises).where(eq(s.dayExercises.id, id));
  return { ok: true };
}

export async function renameDay(id: string, title: string) {
  if (!title?.trim()) throw new HttpError(400, "Give the day a name.");
  await db.update(s.programmeDays).set({ title: title.trim().slice(0, 60) }).where(eq(s.programmeDays.id, id));
  return { ok: true };
}

export async function copyWeekForward(programmeId: string, weekNo: number) {
  const src = await programmeWeek(programmeId, weekNo);
  const [next] = await db.select().from(s.programmeWeeks).where(and(eq(s.programmeWeeks.programmeId, programmeId), eq(s.programmeWeeks.weekNo, src.week + 1)));
  if (!next) throw new HttpError(400, "This is the last week.");
  const targetDays = await db.select().from(s.programmeDays).where(eq(s.programmeDays.weekId, next.id));
  for (const d of src.days) {
    const t = targetDays.find((x) => x.dayIndex === d.dayIndex);
    if (!t) continue;
    await db.delete(s.dayExercises).where(eq(s.dayExercises.dayId, t.id));
    if (d.exercises.length) await db.insert(s.dayExercises).values(d.exercises.map((e, i) => ({ dayId: t.id, exerciseId: e.exerciseId, position: i, sets: e.sets, reps: e.reps, weightKg: e.weightKg, restSec: e.restSec })));
    await db.update(s.programmeDays).set({ title: d.title }).where(eq(s.programmeDays.id, t.id));
  }
  return { ok: true, week: src.week + 1 };
}

// ---------------- exercises & plans ----------------
export async function coachExercises() {
  return { exercises: await db.select({ id: s.exercises.id, name: s.exercises.name, muscleGroup: s.exercises.muscleGroup, equipment: s.exercises.equipment, level: s.exercises.level, timed: s.exercises.timed }).from(s.exercises).orderBy(asc(s.exercises.name)) };
}

export async function createExercise(coachId: string, b: { name: string; muscleGroup: string; equipment: string; level: string; steps: string[]; works?: string }) {
  if (!b.name?.trim()) throw new HttpError(400, "Name the exercise.");
  const slug = b.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Math.random().toString(36).slice(2, 6);
  const steps = (b.steps ?? []).map((x) => x.trim()).filter(Boolean).slice(0, 8);
  const [e] = await db.insert(s.exercises).values({ slug, name: b.name.trim().slice(0, 80), muscleGroup: b.muscleGroup || "Core", equipment: b.equipment || "Bodyweight", level: b.level || "Beginner", works: b.works?.trim() || b.muscleGroup || "", steps: steps.length ? steps : ["Coach will add instructions."], alternatives: [], createdBy: coachId }).returning();
  return { id: e.id };
}

export async function getCoachPlans() {
  return { plans: await db.select().from(s.plans).orderBy(asc(s.plans.sort)) };
}

export async function updatePlan(id: string, b: { priceMonthly?: number; priceYearly?: number; features?: string[] }) {
  const patch: Partial<typeof s.plans.$inferInsert> = {};
  if (b.priceMonthly != null) patch.priceMonthly = Math.max(0, Math.round(b.priceMonthly * 100));
  if (b.priceYearly != null) patch.priceYearly = Math.max(0, Math.round(b.priceYearly * 100));
  if (b.features) patch.features = b.features.map((f) => f.trim()).filter(Boolean).slice(0, 10);
  await db.update(s.plans).set(patch).where(eq(s.plans.id, id));
  return { ok: true };
}

