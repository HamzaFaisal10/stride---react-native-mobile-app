import { and, asc, eq, inArray } from "drizzle-orm";
import { addDays, PROGRAMME_BY_SLUG, prescriptionForWeek, startOfWeek, trainingWeekdays, type Experience } from "@stride/shared";
import type { db as Db } from "@/db";
import { assignments, dayExercises, programmeDays, programmes, programmeWeeks, scheduledSessions } from "@/db/schema";

type DB = typeof Db;
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Conn = DB | Tx;

/** Creates a programme with every week, day and exercise prescription from a template. */
export async function createProgrammeFromTemplate(conn: Conn, slug: string, exerciseIds: Record<string, string>, coachId: string | null) {
  const t = PROGRAMME_BY_SLUG[slug];
  const [p] = await conn.insert(programmes).values({
    slug: t.slug, name: t.name, description: t.description, goal: t.goal, equipment: t.equipment, level: t.level,
    weeks: t.weeks, daysPerWeek: t.days.length, sessionLength: t.sessionLength, coachId,
  }).returning();
  const weekRows = await conn.insert(programmeWeeks).values(
    Array.from({ length: t.weeks }, (_, i) => ({ programmeId: p.id, weekNo: i + 1 })),
  ).returning();
  const dayValues = weekRows.flatMap((w) => t.days.map((d, i) => ({ weekId: w.id, dayIndex: i, title: d.title, focus: d.focus })));
  const dayRows = await conn.insert(programmeDays).values(dayValues).returning();
  const weekNoById = Object.fromEntries(weekRows.map((w) => [w.id, w.weekNo]));
  const exValues = dayRows.flatMap((d) =>
    t.days[d.dayIndex].exercises.map((pr, pos) => {
      const rx = prescriptionForWeek(pr, weekNoById[d.weekId], t.level as Experience);
      return { dayId: d.id, exerciseId: exerciseIds[rx.slug], position: pos, sets: rx.sets, reps: rx.reps, weightKg: rx.weightKg, restSec: rx.restSec };
    }),
  );
  for (let i = 0; i < exValues.length; i += 500) await conn.insert(dayExercises).values(exValues.slice(i, i + 500));
  return p;
}

/**
 * Assigns a programme to a client and puts every session of every week on the calendar.
 * Week 1 starts on the Monday of `startDate`'s week, or on `startDate` itself for new clients so day 1 is today.
 */
export async function assignProgramme(conn: Conn, clientId: string, programmeId: string, startDate: string, alignToMonday = true) {
  await conn.update(assignments).set({ active: false }).where(and(eq(assignments.clientId, clientId), eq(assignments.active, true)));
  const weekStart = alignToMonday ? startOfWeek(startDate) : startDate;
  const [a] = await conn.insert(assignments).values({ clientId, programmeId, startDate: weekStart }).returning();
  const weeks = await conn.select().from(programmeWeeks).where(eq(programmeWeeks.programmeId, programmeId)).orderBy(asc(programmeWeeks.weekNo));
  const days = weeks.length
    ? await conn.select().from(programmeDays).where(inArray(programmeDays.weekId, weeks.map((w) => w.id)))
    : [];
  const perWeek = days.filter((d) => d.weekId === weeks[0]?.id).length;
  const weekdays = trainingWeekdays(perWeek);
  const rows = weeks.flatMap((w) =>
    days.filter((d) => d.weekId === w.id).map((d) => ({
      assignmentId: a.id, clientId, dayId: d.id, weekNo: w.weekNo,
      date: addDays(weekStart, (w.weekNo - 1) * 7 + (weekdays[d.dayIndex] ?? d.dayIndex)),
      status: "planned",
    })),
  );
  if (rows.length) await conn.insert(scheduledSessions).values(rows);
  return a;
}
