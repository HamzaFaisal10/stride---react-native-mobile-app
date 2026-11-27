export type Role = "client" | "coach" | "owner";
export type Goal = "strength" | "fat_loss" | "general" | "running";
export type Experience = "beginner" | "intermediate" | "advanced";
export type Equipment = "gym" | "home" | "dumbbells";
export type PlanTier = "free" | "pro" | "coaching";
export type SessionStatus = "planned" | "done" | "missed" | "rest";
export type MuscleGroup = "Chest" | "Back" | "Legs" | "Shoulders" | "Arms" | "Core" | "Cardio";
export type ExerciseEquipment = "Barbell" | "Dumbbells" | "Cable" | "Machine" | "Bodyweight" | "Kettlebell" | "Bands" | "None";
export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface OnboardingAnswers {
  goal: Goal;
  experience: Experience;
  equipment: Equipment;
  daysPerWeek: number;
  sessionLength: number;
}

export interface MacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface WeekDay {
  date: string; // YYYY-MM-DD
  label: string; // M T W ...
  dayOfMonth: number;
  status: SessionStatus | "today";
  sessionId?: string;
}

export interface SetLogInput {
  exerciseId: string;
  setNo: number;
  reps: number;
  weightKg: number | null;
}

export interface PersonalRecordDTO {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  previousWeightKg: number | null;
  achievedAt: string;
}
