/** Tiny in-memory hand-off between screens (workout result → summary). */
export type WorkoutResult = {
  workoutId: string; title: string; durationMin: number; volumeKg: number; setsCount: number;
  prs: { exerciseId: string; name: string; weightKg: number; reps: number; previousWeightKg: number | null }[];
  date: string;
};
export const store: { lastWorkout: WorkoutResult | null } = { lastWorkout: null };
