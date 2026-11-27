import { EXERCISE_BY_SLUG } from "./exercises";
import type { Equipment, Experience, Goal, MacroTargets, OnboardingAnswers } from "./types";

/** [exercise slug, sets, reps (or seconds when timed), rest seconds] */
export type Prescription = [string, number, number, number];

export interface ProgrammeDayTemplate {
  title: string;
  focus: string;
  exercises: Prescription[];
}

export interface ProgrammeTemplate {
  slug: string;
  name: string;
  description: string;
  goal: Goal;
  equipment: Equipment;
  level: Experience;
  weeks: number;
  sessionLength: number;
  days: ProgrammeDayTemplate[];
}

export const PROGRAMMES: ProgrammeTemplate[] = [
  {
    slug: "strength-foundations", name: "Strength Foundations", goal: "strength", equipment: "gym", level: "intermediate", weeks: 8, sessionLength: 60,
    description: "Upper / lower split built around squat, bench, deadlift and press, with weights that go up every week.",
    days: [
      { title: "Lower Body Strength", focus: "Squat focus", exercises: [["back-squat", 4, 5, 180], ["romanian-deadlift", 3, 8, 120], ["walking-lunge", 3, 10, 90], ["calf-raise", 3, 12, 60], ["plank", 3, 45, 60]] },
      { title: "Upper Body Push", focus: "Bench and press", exercises: [["bench-press", 4, 6, 120], ["overhead-press", 3, 8, 90], ["incline-db-press", 3, 10, 90], ["cable-fly", 3, 12, 60], ["lateral-raise", 3, 15, 45], ["triceps-pushdown", 3, 12, 45]] },
      { title: "Lower Body Volume", focus: "Deadlift focus", exercises: [["deadlift", 3, 5, 180], ["front-squat", 3, 8, 120], ["hip-thrust", 3, 10, 90], ["leg-curl", 3, 12, 60], ["leg-extension", 3, 12, 60], ["hanging-knee-raise", 3, 12, 60]] },
      { title: "Upper Pull + Core", focus: "Back and arms", exercises: [["pull-up", 4, 6, 120], ["barbell-row", 3, 8, 90], ["seated-cable-row", 3, 10, 90], ["face-pull", 3, 15, 45], ["hammer-curl", 3, 12, 60], ["cable-crunch", 3, 12, 60]] },
    ],
  },
  {
    slug: "hypertrophy-12", name: "Hypertrophy 12", goal: "strength", equipment: "gym", level: "advanced", weeks: 12, sessionLength: 75,
    description: "Higher volume upper / lower plan for experienced lifters who want to build muscle while staying strong.",
    days: [
      { title: "Upper Strength", focus: "Heavy upper", exercises: [["bench-press", 4, 5, 150], ["barbell-row", 4, 6, 120], ["overhead-press", 3, 8, 90], ["pull-up", 3, 8, 90], ["db-curl", 3, 12, 60], ["overhead-triceps-extension", 3, 12, 60]] },
      { title: "Lower Strength", focus: "Heavy lower", exercises: [["back-squat", 4, 5, 180], ["romanian-deadlift", 4, 8, 120], ["split-squat", 3, 10, 90], ["leg-curl", 3, 12, 60], ["calf-raise", 4, 12, 45]] },
      { title: "Upper Volume", focus: "Pump work", exercises: [["incline-db-press", 4, 10, 90], ["lat-pulldown", 4, 10, 90], ["arnold-press", 3, 12, 60], ["cable-fly", 3, 15, 45], ["face-pull", 3, 15, 45], ["hammer-curl", 3, 12, 45]] },
      { title: "Lower Volume", focus: "Glutes and hamstrings", exercises: [["deadlift", 3, 5, 180], ["hip-thrust", 4, 10, 90], ["leg-press", 3, 12, 90], ["leg-extension", 3, 15, 60], ["hanging-knee-raise", 3, 15, 60]] },
    ],
  },
  {
    slug: "fat-loss-engine", name: "Fat Loss Engine", goal: "fat_loss", equipment: "gym", level: "intermediate", weeks: 10, sessionLength: 45,
    description: "Full-body strength circuits plus short conditioning finishers to burn fat and keep your muscle.",
    days: [
      { title: "Full Body A", focus: "Strength circuit", exercises: [["goblet-squat", 3, 12, 60], ["db-bench-press", 3, 10, 60], ["db-row", 3, 10, 60], ["kb-swing", 3, 15, 45], ["mountain-climber", 3, 30, 30]] },
      { title: "Full Body B", focus: "Hinge and pull", exercises: [["romanian-deadlift", 3, 10, 75], ["lat-pulldown", 3, 12, 60], ["seated-db-press", 3, 10, 60], ["walking-lunge", 3, 12, 60], ["plank", 3, 40, 30]] },
      { title: "Conditioning", focus: "Intervals", exercises: [["intervals", 6, 60, 60], ["jump-rope", 3, 60, 45], ["russian-twist", 3, 20, 30]] },
      { title: "Full Body C", focus: "Push and legs", exercises: [["leg-press", 3, 12, 75], ["incline-db-press", 3, 12, 60], ["seated-cable-row", 3, 12, 60], ["glute-bridge", 3, 15, 45], ["dead-bug", 3, 12, 30]] },
    ],
  },
  {
    slug: "full-body-3", name: "Full Body Fit", goal: "general", equipment: "gym", level: "beginner", weeks: 8, sessionLength: 45,
    description: "Three simple full-body sessions a week to get fitter, stronger and moving better.",
    days: [
      { title: "Full Body A", focus: "Squat and push", exercises: [["goblet-squat", 3, 10, 90], ["db-bench-press", 3, 10, 90], ["lat-pulldown", 3, 10, 75], ["plank", 3, 30, 45]] },
      { title: "Full Body B", focus: "Hinge and pull", exercises: [["db-romanian-deadlift", 3, 10, 90], ["seated-cable-row", 3, 10, 75], ["seated-db-press", 3, 10, 75], ["dead-bug", 3, 10, 45]] },
      { title: "Full Body C", focus: "Legs and conditioning", exercises: [["leg-press", 3, 12, 90], ["push-up", 3, 10, 60], ["db-row", 3, 10, 60], ["brisk-walk", 1, 900, 0]] },
    ],
  },
  {
    slug: "home-strength", name: "Home Strength", goal: "general", equipment: "home", level: "beginner", weeks: 6, sessionLength: 40,
    description: "No equipment needed. Bodyweight strength you can do in a living room, getting harder every week.",
    days: [
      { title: "Lower Body", focus: "Legs and glutes", exercises: [["bodyweight-squat", 4, 15, 60], ["reverse-lunge", 3, 12, 60], ["glute-bridge", 3, 15, 45], ["single-leg-bridge", 3, 10, 45], ["side-plank", 3, 30, 30]] },
      { title: "Upper Body", focus: "Push and pull", exercises: [["push-up", 4, 10, 60], ["inverted-row", 4, 10, 60], ["pike-push-up", 3, 8, 60], ["bench-dip", 3, 12, 45], ["superman", 3, 30, 30]] },
      { title: "Full Body Burn", focus: "Conditioning", exercises: [["bodyweight-squat", 3, 20, 45], ["push-up", 3, 12, 45], ["mountain-climber", 4, 30, 30], ["dead-bug", 3, 12, 30], ["plank", 3, 45, 30]] },
    ],
  },
  {
    slug: "dumbbell-builder", name: "Dumbbell Builder", goal: "strength", equipment: "dumbbells", level: "beginner", weeks: 8, sessionLength: 45,
    description: "Build real strength with one pair of adjustable dumbbells, at home or in a small gym.",
    days: [
      { title: "Push + Legs", focus: "Chest, shoulders, quads", exercises: [["goblet-squat", 4, 10, 90], ["db-bench-press", 4, 10, 90], ["seated-db-press", 3, 10, 75], ["split-squat", 3, 10, 60], ["overhead-triceps-extension", 3, 12, 45]] },
      { title: "Pull + Hinge", focus: "Back, hamstrings", exercises: [["db-romanian-deadlift", 4, 10, 90], ["db-row", 4, 10, 75], ["chest-supported-row", 3, 12, 60], ["db-hip-thrust", 3, 12, 60], ["hammer-curl", 3, 12, 45]] },
      { title: "Full Body", focus: "Strength and core", exercises: [["walking-lunge", 3, 12, 75], ["incline-db-press", 3, 10, 75], ["single-leg-rdl", 3, 10, 60], ["lateral-raise", 3, 15, 45], ["russian-twist", 3, 20, 30]] },
    ],
  },
  {
    slug: "5k-builder", name: "5K Builder", goal: "running", equipment: "home", level: "beginner", weeks: 10, sessionLength: 40,
    description: "Three runs a week plus one strength session to run a faster, stronger 5K without getting hurt.",
    days: [
      { title: "Easy Run", focus: "Aerobic base", exercises: [["easy-run", 1, 1500, 0], ["calf-raise", 3, 15, 45]] },
      { title: "Intervals", focus: "Speed", exercises: [["intervals", 6, 90, 90], ["plank", 3, 40, 30]] },
      { title: "Runner Strength", focus: "Legs and core", exercises: [["split-squat", 3, 10, 60], ["single-leg-rdl", 3, 10, 60], ["glute-bridge", 3, 15, 45], ["side-plank", 3, 30, 30]] },
      { title: "Long Run", focus: "Endurance", exercises: [["long-run", 1, 2400, 0]] },
    ],
  },
];

export const PROGRAMME_BY_SLUG: Record<string, ProgrammeTemplate> = Object.fromEntries(PROGRAMMES.map((p) => [p.slug, p]));

/** Weekday indexes (0 = Monday) a programme is scheduled on, by number of training days. */
export function trainingWeekdays(days: number): number[] {
  return ({ 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] } as Record<number, number[]>)[days] ?? [0, 2, 4];
}

const LEVEL_FACTOR: Record<Experience, number> = { beginner: 0.65, intermediate: 1, advanced: 1.25 };

/** Round to the nearest 2.5 kg plate jump (or 1 kg for light dumbbell work). */
export function roundLoad(kg: number): number {
  if (kg < 12) return Math.max(1, Math.round(kg));
  return Math.round(kg / 2.5) * 2.5;
}

/**
 * Prescription for a given week. Weight goes up ~2.5% a week, week 4 and week 8 are lighter deload weeks,
 * bodyweight and timed work adds reps or seconds instead.
 */
export function prescriptionForWeek(p: Prescription, week: number, level: Experience) {
  const [slug, baseSets, baseReps, rest] = p;
  const ex = EXERCISE_BY_SLUG[slug];
  const deload = week % 4 === 0;
  const sets = deload ? Math.max(1, baseSets - 1) : baseSets;
  let reps = baseReps;
  let weightKg: number | null = null;
  if (ex?.baseKg) {
    const growth = 1 + 0.025 * (week - 1);
    weightKg = roundLoad(ex.baseKg * LEVEL_FACTOR[level] * growth * (deload ? 0.85 : 1));
  } else if (ex?.timed) {
    reps = Math.round(baseReps * (1 + 0.05 * (week - 1)));
  } else {
    reps = baseReps + Math.floor((week - 1) / 2);
  }
  return { slug, sets, reps, weightKg, restSec: rest };
}

export interface Recommendation {
  programmeSlug: string;
  reasons: { label: string; value: string }[];
}

const GOAL_LABEL: Record<Goal, string> = { strength: "Build strength", fat_loss: "Lose fat", general: "General fitness", running: "Run better" };
const EXP_LABEL: Record<Experience, string> = { beginner: "New to training", intermediate: "Some experience", advanced: "Experienced" };
const EQ_LABEL: Record<Equipment, string> = { gym: "Full gym", home: "Home, no equipment", dumbbells: "Dumbbells only" };

/** Rule engine that maps onboarding answers to a programme and explains why. */
export function recommendProgramme(a: OnboardingAnswers): Recommendation {
  let slug: string;
  if (a.goal === "running") slug = "5k-builder";
  else if (a.equipment === "home") slug = "home-strength";
  else if (a.equipment === "dumbbells") slug = "dumbbell-builder";
  else if (a.goal === "fat_loss") slug = "fat-loss-engine";
  else if (a.goal === "strength") slug = a.experience === "advanced" ? "hypertrophy-12" : a.daysPerWeek >= 4 ? "strength-foundations" : "full-body-3";
  else slug = a.daysPerWeek >= 4 && a.experience !== "beginner" ? "strength-foundations" : "full-body-3";
  const p = PROGRAMME_BY_SLUG[slug];
  return {
    programmeSlug: slug,
    reasons: [
      { label: "Goal", value: GOAL_LABEL[a.goal] },
      { label: "Level", value: EXP_LABEL[a.experience] },
      { label: "Equipment", value: EQ_LABEL[a.equipment] },
      { label: "Schedule", value: `${p.days.length} days · ${p.sessionLength} min` },
    ],
  };
}

/** Daily calorie and macro targets from goal and body weight. */
export function macroTargets(goal: Goal, weightKg: number): MacroTargets {
  const kcalPerKg = { strength: 33, general: 31, fat_loss: 26, running: 32 }[goal];
  const calories = Math.round((weightKg * kcalPerKg) / 10) * 10;
  const proteinG = Math.round(weightKg * (goal === "fat_loss" ? 2.2 : 2.0));
  const fatG = Math.round(weightKg * 0.9);
  const carbsG = Math.max(50, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
  return { calories, proteinG, carbsG, fatG };
}

/** Estimated one-rep max (Epley). */
export function e1rm(weightKg: number, reps: number): number {
  return reps <= 1 ? weightKg : weightKg * (1 + reps / 30);
}
