import { sql, eq, asc, inArray, and, gte } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { addDays, e1rm, EXERCISES, macroTargets, toISODate, startOfWeek, roundLoad, type Goal } from "@stride/shared";
import type { db as Db } from "./index";
import * as s from "./schema";
import { assignProgramme, createProgrammeFromTemplate } from "@/server/programme";

type DB = typeof Db;

/** Bump when the sample data changes so the next deploy reloads it. */
export const SEED_VERSION = "2";

export const SEED_ACCOUNTS = {
  client: { email: "sara.malik@mail.com", password: "StrideClient24" },
  coach: { email: "ryan@strideperformance.co", password: "StrideCoach24" },
};

/** Small deterministic random generator so every reset looks the same. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FOODS: [string, string, number, number, number, number][] = [
  ["Greek yogurt, 2%", "200 g", 146, 20, 8, 4], ["Rolled oats", "50 g dry", 190, 7, 32, 3.5], ["Blueberries", "1 cup", 85, 1, 21, 0.5],
  ["Banana", "1 medium", 105, 1.3, 27, 0.4], ["Whole eggs", "2 large", 143, 12.6, 0.7, 9.5], ["Egg whites", "150 g", 78, 16, 1, 0.3],
  ["Wholegrain toast", "2 slices", 160, 8, 28, 2], ["Peanut butter", "1 tbsp", 95, 3.5, 3, 8], ["Avocado", "half", 120, 1.5, 6, 11],
  ["Chicken breast", "150 g cooked", 248, 46, 0, 5.4], ["Chicken rice bowl", "1 bowl", 640, 45, 78, 14], ["Basmati rice", "1 cup cooked", 205, 4.3, 45, 0.4],
  ["Brown rice", "1 cup cooked", 216, 5, 45, 1.8], ["Sweet potato", "200 g baked", 180, 4, 41, 0.3], ["Grilled salmon", "150 g", 312, 34, 0, 19],
  ["Lean beef mince", "150 g cooked", 330, 39, 0, 19], ["Tuna, canned in water", "1 can", 120, 26, 0, 1], ["Tofu, firm", "150 g", 216, 24, 4, 12],
  ["Lentil dal", "1 cup", 230, 18, 40, 0.8], ["Chickpeas", "1 cup", 270, 15, 45, 4], ["Roasted vegetables", "1 cup", 120, 3, 18, 5],
  ["Greek salad", "1 bowl", 190, 5, 10, 15], ["Mixed salad", "1 bowl", 45, 2, 8, 0.5], ["Broccoli", "1 cup", 55, 3.7, 11, 0.6],
  ["Whole wheat pasta", "1 cup cooked", 174, 7.5, 37, 0.8], ["Tomato pasta sauce", "half cup", 70, 2, 12, 2], ["Protein shake (whey)", "1 scoop + water", 120, 24, 3, 1.5],
  ["Protein bar", "1 bar", 210, 20, 22, 7], ["Almonds", "30 g", 174, 6, 6, 15], ["Apple", "1 medium", 95, 0.5, 25, 0.3],
  ["Cottage cheese", "150 g", 147, 17, 5, 6.5], ["Milk, semi-skimmed", "250 ml", 125, 8.5, 12, 4.5], ["Wholemeal wrap", "1 wrap", 180, 6, 30, 4],
  ["Hummus", "2 tbsp", 70, 2, 4, 5], ["Dark chocolate", "20 g", 120, 1.5, 9, 8.5], ["Turkey sandwich", "1 sandwich", 380, 28, 40, 10],
  ["Chicken tikka", "200 g", 300, 40, 6, 12], ["Naan bread", "1 piece", 260, 9, 45, 5], ["Orange juice", "250 ml", 110, 2, 26, 0.3],
];

const CLIENTS: { name: string; email: string; slug: string; weekOffset: number; adherence: number; weight: number; trend: number; goal: Goal; plan: string; factor: number }[] = [
  { name: "Sara Malik", email: SEED_ACCOUNTS.client.email, slug: "strength-foundations", weekOffset: 2, adherence: 0.95, weight: 74.2, trend: -0.25, goal: "strength", plan: "pro", factor: 0.82 },
  { name: "Daniel Price", email: "dan.price@mail.com", slug: "fat-loss-engine", weekOffset: 4, adherence: 0.55, weight: 96.5, trend: -0.3, goal: "fat_loss", plan: "coaching", factor: 1.1 },
  { name: "Aisha Khan", email: "aisha.k@mail.com", slug: "strength-foundations", weekOffset: 5, adherence: 0.82, weight: 63, trend: -0.1, goal: "strength", plan: "coaching", factor: 0.7 },
  { name: "Maya Chen", email: "maya.chen@mail.com", slug: "hypertrophy-12", weekOffset: 5, adherence: 0.97, weight: 58.4, trend: 0.05, goal: "strength", plan: "coaching", factor: 0.62 },
  { name: "Tom Becker", email: "tom.becker@mail.com", slug: "strength-foundations", weekOffset: 1, adherence: 0.75, weight: 88, trend: -0.15, goal: "strength", plan: "coaching", factor: 1.15 },
  { name: "Leo Martins", email: "leo.martins@mail.com", slug: "home-strength", weekOffset: 1, adherence: 0.88, weight: 79, trend: -0.2, goal: "general", plan: "coaching", factor: 1 },
  { name: "Hannah Okafor", email: "hannah.o@mail.com", slug: "5k-builder", weekOffset: 8, adherence: 1, weight: 61.5, trend: -0.1, goal: "running", plan: "coaching", factor: 1 },
  { name: "James Wright", email: "j.wright@mail.com", slug: "fat-loss-engine", weekOffset: 0, adherence: 0.6, weight: 102, trend: -0.4, goal: "fat_loss", plan: "coaching", factor: 1.05 },
];

const DEMO: Record<string, string> = Object.fromEntries([
  ...["back-squat", "front-squat", "goblet-squat", "bodyweight-squat", "split-squat", "walking-lunge", "reverse-lunge"].map((x) => [x, "squat"]),
  ...["romanian-deadlift", "db-romanian-deadlift", "deadlift", "good-morning", "kb-swing", "single-leg-rdl"].map((x) => [x, "hinge"]),
  ...["overhead-press", "seated-db-press", "arnold-press", "landmine-press"].map((x) => [x, "press"]),
  ...["barbell-row", "db-row", "chest-supported-row", "seated-cable-row"].map((x) => [x, "row"]),
  ...["db-curl", "hammer-curl", "barbell-curl"].map((x) => [x, "curl"]),
]);
const demo = (slug: string) => (DEMO[slug] ? `/media/demo-${DEMO[slug]}.mp4` : null);

const COACH_NOTES = [
  "Great week. Keep the same weights next week and focus on clean reps.",
  "Nice work hitting all sessions. Sleep looks low, try to get to bed 30 minutes earlier.",
  "Energy is down, so we will drop the volume a little next week. Trust the process.",
  "Weight is moving the right way. Keep protein high on rest days too.",
];

/** Wipes every table and fills the database with a realistic coaching business. `today` is YYYY-MM-DD. */
export async function seedDatabase(db: DB, today = toISODate(new Date())) {
  const rand = rng(42);
  const tables = [
    "messages", "threads", "form_checks", "checkins", "meal_logs", "foods", "progress_photos", "body_metrics", "personal_records",
    "set_logs", "workout_logs", "scheduled_sessions", "assignments", "day_exercises", "programme_days", "programme_weeks",
    "programmes", "exercises", "plans", "profiles", "verification", "account", "session", '"user"',
  ];
  await db.execute(sql.raw(`TRUNCATE ${tables.join(", ")} RESTART IDENTITY CASCADE`));

  // ---- exercises ----
  const exRows = await db.insert(s.exercises).values(EXERCISES.map((e) => ({
    slug: e.slug, name: e.name, muscleGroup: e.muscleGroup, equipment: e.equipment, level: e.level, works: e.works,
    steps: e.steps, alternatives: e.alternatives, timed: !!e.timed, videoUrl: demo(e.slug),
  }))).returning({ id: s.exercises.id, slug: s.exercises.slug, name: s.exercises.name });
  const exId = Object.fromEntries(exRows.map((e) => [e.slug, e.id]));

  // ---- plans ----
  await db.insert(s.plans).values([
    { slug: "free", name: "Free", priceMonthly: 0, priceYearly: 0, sort: 0, features: ["Starter programmes", "Workout logging and rest timer", "Exercise library"] },
    { slug: "pro", name: "Pro", priceMonthly: 1200, priceYearly: 900, sort: 1, features: ["All programmes and personalised plans", "Nutrition targets and meal log", "Full progress analytics and PR history"] },
    { slug: "coaching", name: "Coaching", priceMonthly: 8900, priceYearly: 7100, sort: 2, features: ["Everything in Pro", "1:1 coaching with Ryan Hale", "Weekly check-ins with written replies", "Video form-check reviews", "Direct chat with your coach"] },
  ]);

  // ---- foods ----
  const foodRows = await db.insert(s.foods).values(FOODS.map(([name, serving, kcal, p, c, f]) => ({ name, serving, kcal, proteinG: p, carbsG: c, fatG: f }))).returning();
  const food = Object.fromEntries(foodRows.map((f) => [f.name, f]));

  // ---- people ----
  const now = new Date();
  const coachId = crypto.randomUUID();
  const coachHash = await hashPassword(SEED_ACCOUNTS.coach.password);
  const clientHash = await hashPassword(SEED_ACCOUNTS.client.password);
  await db.insert(s.user).values({ id: coachId, name: "Ryan Hale", email: SEED_ACCOUNTS.coach.email, emailVerified: true, role: "coach", plan: "coaching" });
  await db.insert(s.account).values({ id: crypto.randomUUID(), accountId: coachId, providerId: "credential", userId: coachId, password: coachHash });

  // ---- programmes ----
  const programmeIds: Record<string, string> = {};
  for (const slug of ["strength-foundations", "hypertrophy-12", "fat-loss-engine", "full-body-3", "home-strength", "dumbbell-builder", "5k-builder"]) {
    const p = await createProgrammeFromTemplate(db, slug, exId, coachId);
    programmeIds[slug] = p.id;
  }

  const thisMonday = startOfWeek(today);
  for (const [ci, c] of CLIENTS.entries()) {
    const uid = crypto.randomUUID();
    await db.insert(s.user).values({ id: uid, name: c.name, email: c.email, emailVerified: true, role: "client", plan: c.plan, coachId, createdAt: new Date(Date.parse(addDays(thisMonday, -c.weekOffset * 7 - 3))) });
    await db.insert(s.account).values({ id: crypto.randomUUID(), accountId: uid, providerId: "credential", userId: uid, password: clientHash });
    const t = macroTargets(c.goal, c.weight);
    const prog = (await db.select().from(s.programmes).where(eq(s.programmes.id, programmeIds[c.slug])))[0];
    await db.insert(s.profiles).values({
      userId: uid, goal: c.goal, experience: prog.level, equipment: prog.equipment, daysPerWeek: prog.daysPerWeek, sessionLength: prog.sessionLength,
      heightCm: 160 + Math.round(rand() * 25), startWeightKg: c.weight, calories: t.calories, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG,
      onboardedAt: now,
    });
    const startDate = addDays(thisMonday, -c.weekOffset * 7);
    if (ci === 0) {
      // Sara finished four weeks of Full Body Fit before moving to her current programme, so her charts have history.
      const prior = await assignProgramme(db, uid, programmeIds["full-body-3"], addDays(startDate, -28));
      await db.delete(s.scheduledSessions).where(and(eq(s.scheduledSessions.assignmentId, prior.id), gte(s.scheduledSessions.date, startDate)));
    }
    await assignProgramme(db, uid, programmeIds[c.slug], startDate);

    // ---- past sessions: done or missed, with full set logs and PRs ----
    const sessions = await db.select().from(s.scheduledSessions).where(eq(s.scheduledSessions.clientId, uid)).orderBy(asc(s.scheduledSessions.date));
    const past = sessions.filter((x) => x.date < today);
    const dayIds = [...new Set(past.map((x) => x.dayId))];
    const rx = dayIds.length ? await db.select().from(s.dayExercises).where(inArray(s.dayExercises.dayId, dayIds)).orderBy(asc(s.dayExercises.position)) : [];
    const days = dayIds.length ? await db.select().from(s.programmeDays).where(inArray(s.programmeDays.id, dayIds)) : [];
    const dayTitle = Object.fromEntries(days.map((d) => [d.id, d.title]));
    const best: Record<string, { e: number; w: number }> = {};
    for (const [si, sess] of past.entries()) {
      // Sara never misses in the last week so her streak looks right; others follow adherence.
      const recent = sess.date >= addDays(today, -7);
      const done = ci === 0 ? (recent ? true : rand() < c.adherence) : rand() < c.adherence;
      await db.update(s.scheduledSessions).set({ status: done ? "done" : "missed" }).where(eq(s.scheduledSessions.id, sess.id));
      if (!done) continue;
      const items = rx.filter((r) => r.dayId === sess.dayId);
      const started = new Date(Date.parse(sess.date + "T07:05:00Z") + Math.round(rand() * 40) * 60000);
      let volume = 0; let sets = 0;
      const setValues: (typeof s.setLogs.$inferInsert)[] = [];
      const [log] = await db.insert(s.workoutLogs).values({
        clientId: uid, scheduledSessionId: sess.id, title: dayTitle[sess.dayId], startedAt: started, completedAt: started, durationMin: 0, feeling: 2 + Math.round(rand() * 2),
      }).returning();
      for (const it of items) {
        for (let n = 1; n <= it.sets; n++) {
          const w = it.weightKg ? roundLoad(it.weightKg * c.factor + (si > past.length - 4 ? 2.5 : 0)) : null;
          const reps = Math.max(1, it.reps - (n === it.sets && rand() < 0.3 ? 1 : 0));
          setValues.push({ workoutLogId: log.id, exerciseId: it.exerciseId, setNo: n, reps, weightKg: w, completedAt: started });
          sets++; if (w) volume += w * reps;
          if (w) {
            const e = e1rm(w, reps);
            const prev = best[it.exerciseId];
            if (!prev || e > prev.e + 0.01) {
              if (prev) await db.insert(s.personalRecords).values({ clientId: uid, exerciseId: it.exerciseId, weightKg: w, reps, e1rm: e, previousWeightKg: prev.w, workoutLogId: log.id, achievedAt: started });
              best[it.exerciseId] = { e, w };
            }
          }
        }
      }
      if (setValues.length) await db.insert(s.setLogs).values(setValues);
      const duration = 38 + Math.round(rand() * 25);
      await db.update(s.workoutLogs).set({ volumeKg: volume, setsCount: sets, durationMin: duration, completedAt: new Date(started.getTime() + duration * 60000) }).where(eq(s.workoutLogs.id, log.id));
    }

    // ---- body weight, weekly since start ----
    const weeksIn = c.weekOffset + 1;
    const metricWeeks = ci === 0 ? weeksIn + 4 : weeksIn;
    const metricStart = ci === 0 ? addDays(startDate, -28) : startDate;
    const metrics = Array.from({ length: metricWeeks + 1 }, (_, i) => ({
      clientId: uid, date: addDays(metricStart, i * 7 - 7), weightKg: Math.round((c.weight + c.trend * i + (rand() - 0.5) * 0.3) * 10) / 10,
    })).filter((m) => m.date <= today);
    if (metrics.length) await db.insert(s.bodyMetrics).values(metrics);

    // ---- weekly check-ins (Sunday) ----
    for (let w = 1; w <= weeksIn; w++) {
      const due = addDays(startDate, w * 7 - 1);
      const submitted = due < today || (due === today && ci !== 2);
      const overdue = ci === 2 && w === weeksIn - 1;
      const replied = submitted && !overdue && (w < weeksIn - 1 || ci === 3);
      await db.insert(s.checkins).values({
        clientId: uid, weekNo: w, dueDate: due,
        submittedAt: submitted && !overdue ? new Date(Date.parse(due + "T18:20:00Z")) : null,
        weightKg: submitted && !overdue ? metrics[Math.min(w, metrics.length - 1)]?.weightKg ?? c.weight : null,
        energy: submitted && !overdue ? 2 + Math.round(rand() * 3) : null,
        sleep: submitted && !overdue ? ["6–7 h", "7–8 h", "7–8 h", "8 h +"][Math.floor(rand() * 4)] : null,
        soreness: submitted && !overdue ? ["Low", "Medium", "Medium", "High"][Math.floor(rand() * 4)] : null,
        notes: submitted && !overdue ? ["Felt strong this week.", "Busy at work, missed one walk.", "Knees a bit sore after lunges.", "Sleep has been better, energy up."][Math.floor(rand() * 4)] : null,
        coachReply: replied ? COACH_NOTES[Math.floor(rand() * COACH_NOTES.length)] : null,
        repliedAt: replied ? new Date(Date.parse(due + "T20:00:00Z")) : null,
      });
    }

    // ---- chat thread ----
    const [thread] = await db.insert(s.threads).values({ clientId: uid, coachId }).returning();
    const first = c.name.split(" ")[0];
    const at = (daysAgo: number, hh: number, mm: number) => new Date(Date.parse(addDays(today, -daysAgo) + `T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00Z`));
    if (ci === 0) {
      const [fc] = await db.insert(s.formChecks).values({
        clientId: uid, exerciseId: exId["overhead-press"], videoUrl: demo("overhead-press"), question: "My left shoulder feels tight near the top. Am I pressing in the right path?", status: "in_review", createdAt: at(0, 3, 58),
      }).returning();
      await db.insert(s.formChecks).values([
        { clientId: uid, exerciseId: exId["back-squat"], videoUrl: demo("back-squat"), question: "Am I hitting depth on these?", status: "feedback_ready", coachFeedback: "Depth is great. Keep your chest up out of the hole and push your knees out.", createdAt: at(7, 6, 10), reviewedAt: at(7, 15, 0) },
        { clientId: uid, exerciseId: exId["romanian-deadlift"], videoUrl: demo("romanian-deadlift"), question: "Does my back look flat?", status: "feedback_ready", coachFeedback: "Hinge looks good. The bar drifted forward a little, keep it touching your legs.", createdAt: at(14, 6, 30), reviewedAt: at(14, 18, 0) },
      ]);
      await db.insert(s.messages).values([
        { threadId: thread.id, senderId: coachId, text: "Welcome to Stride, Sara! Your programme is live. Message me any time.", createdAt: at(16, 9, 0), readAt: at(16, 9, 30) },
        { threadId: thread.id, senderId: uid, text: "Thanks Ryan! Excited to get started.", createdAt: at(16, 9, 32), readAt: at(16, 10, 0) },
        { threadId: thread.id, senderId: coachId, text: "Squats looked strong this week. Keep rest at 2 minutes on the presses today.", createdAt: at(0, 3, 12) },
        { threadId: thread.id, senderId: uid, text: "Will do. My left shoulder felt a bit tight on the last set of overhead press last week.", createdAt: at(0, 3, 40), readAt: at(0, 3, 45) },
        { threadId: thread.id, senderId: coachId, text: "Film set 1 today and send it as a form check. I'll take a look tonight.", createdAt: at(0, 3, 46) },
        { threadId: thread.id, senderId: uid, text: "Form check: Overhead Press", formCheckId: fc.id, createdAt: at(0, 3, 58), readAt: at(0, 4, 0) },
      ]);
    } else {
      await db.insert(s.messages).values([
        { threadId: thread.id, senderId: coachId, text: `Hey ${first}, how did this week's sessions feel?`, createdAt: at(2, 8, 15), readAt: at(2, 9, 0) },
        { threadId: thread.id, senderId: uid, text: ["Tough but good!", "Missed one, work was crazy.", "Feeling stronger already.", "Legs are sore but happy."][ci % 4], createdAt: at(1 + (ci % 2), 18, 5), readAt: ci % 3 === 0 ? null : at(1, 19, 0) },
      ]);
      if (ci === 4 || ci === 2) {
        await db.insert(s.formChecks).values({ clientId: uid, exerciseId: exId[ci === 4 ? "back-squat" : "hip-thrust"], videoUrl: ci === 4 ? demo("back-squat") : "/media/demo-hinge.mp4", question: ci === 4 ? "Knee feels off at the bottom, is my form ok?" : "Am I using my glutes or my back?", status: "submitted", createdAt: at(1, 17, 30) });
      }
    }

    // ---- today's meals for Sara ----
    if (ci === 0) {
      const meal = (date: string, m: string, name: string, servings = 1) => {
        const f = food[name];
        return { clientId: uid, date, meal: m, foodId: f.id, name: f.name, servings, kcal: Math.round(f.kcal * servings), proteinG: f.proteinG * servings, carbsG: f.carbsG * servings, fatG: f.fatG * servings };
      };
      const rows = [
        meal(today, "breakfast", "Greek yogurt, 2%"), meal(today, "breakfast", "Rolled oats"), meal(today, "breakfast", "Blueberries"),
        meal(today, "lunch", "Chicken rice bowl"), meal(today, "snack", "Protein shake (whey)"), meal(today, "snack", "Banana"),
      ];
      for (let d = 1; d <= 6; d++) {
        const day = addDays(today, -d);
        rows.push(meal(day, "breakfast", "Whole eggs"), meal(day, "breakfast", "Wholegrain toast"), meal(day, "lunch", d % 2 ? "Chicken tikka" : "Turkey sandwich"),
          meal(day, "snack", "Protein bar"), meal(day, "dinner", d % 2 ? "Grilled salmon" : "Lean beef mince"), meal(day, "dinner", "Basmati rice"), meal(day, "dinner", "Roasted vegetables"));
      }
      await db.insert(s.mealLogs).values(rows);
    }
  }
  await db.insert(s.appMeta).values({ key: "seed_version", value: SEED_VERSION }).onConflictDoUpdate({ target: s.appMeta.key, set: { value: SEED_VERSION } });
  return { coachId };
}
