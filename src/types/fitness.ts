export type SportType = "gym" | "running" | "swimming" | "walking";

export const SPORTS: SportType[] = ["gym", "running", "swimming", "walking"];

export type TimeRange = "1M" | "3M" | "6M" | "ALL";

export interface GymSet {
  id: string;
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  completed: boolean;
}

export interface GymExercise {
  id: string;
  workout_id: string;
  name: string;
  normalized_name: string;
  order_index: number;
  superset_group_id: string | null;
  notes: string | null;
  sets: GymSet[];
}

export interface Workout {
  id: string;
  user_id: string;
  sport: SportType;
  performed_at: string; // ISO string
  name: string | null;
  duration_seconds: number | null;
  description: string | null;

  // Cardio / sport-specific optional metrics
  distance_meters: number | null;
  calories: number | null;
  avg_heart_rate: number | null;
  avg_speed_kmh: number | null;
  avg_pace_sec_100m: number | null;
  avg_swolf: number | null;

  created_at: string;

  // Hydrated for gym workouts
  exercises?: GymExercise[];
}

export interface BodyMetric {
  id: string;
  user_id: string;
  recorded_at: string; // ISO string
  weight_kg: number | null;
  muscle_mass_kg: number | null;
  fat_mass_kg: number | null;
  body_fat_pct: number | null;
  notes: string | null;
  created_at: string;
}

// Draft / Input types for creating & updating records (all measurements optional)
export interface GymSetDraft {
  id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  completed: boolean;
}

export interface GymExerciseDraft {
  id: string;
  name: string;
  order_index: number;
  superset_group_id: string | null;
  notes: string | null;
  sets: GymSetDraft[];
}

export interface WorkoutInput {
  id?: string;
  sport: SportType;
  performed_at: string;
  name?: string | null;
  duration_seconds?: number | null;
  description?: string | null;
  distance_meters?: number | null;
  calories?: number | null;
  avg_heart_rate?: number | null;
  avg_speed_kmh?: number | null;
  avg_pace_sec_100m?: number | null;
  avg_swolf?: number | null;
  exercises?: GymExerciseDraft[];
}

export interface BodyMetricInput {
  id?: string;
  recorded_at: string;
  weight_kg?: number | null;
  muscle_mass_kg?: number | null;
  fat_mass_kg?: number | null;
  body_fat_pct?: number | null;
  notes?: string | null;
}

export interface SportMeta {
  id: SportType;
  label: string;
  shortLabel: string;
  color: string; // Primary chart/accent hex
  softBg: string; // Tailwind class for subtle surface tint
  textClass: string; // Tailwind class for accent text
  borderClass: string; // Tailwind class for subtle hairline tint
}

export const SPORT_META: Record<SportType, SportMeta> = {
  gym: {
    id: "gym",
    label: "Gym",
    shortLabel: "Gym",
    color: "#F59E0B",
    softBg: "bg-amber-500/12 dark:bg-amber-500/15",
    textClass: "text-amber-600 dark:text-amber-400",
    borderClass: "border-amber-500/25",
  },
  running: {
    id: "running",
    label: "Running",
    shortLabel: "Run",
    color: "#10B981",
    softBg: "bg-emerald-500/12 dark:bg-emerald-500/15",
    textClass: "text-emerald-600 dark:text-emerald-400",
    borderClass: "border-emerald-500/25",
  },
  swimming: {
    id: "swimming",
    label: "Swimming",
    shortLabel: "Swim",
    color: "#38BDF8",
    softBg: "bg-sky-500/12 dark:bg-sky-500/15",
    textClass: "text-sky-600 dark:text-sky-400",
    borderClass: "border-sky-500/25",
  },
  walking: {
    id: "walking",
    label: "Walking",
    shortLabel: "Walk",
    color: "#FB7185",
    softBg: "bg-rose-500/12 dark:bg-rose-500/15",
    textClass: "text-rose-600 dark:text-rose-400",
    borderClass: "border-rose-500/25",
  },
};

export type BodyMetricKey =
  | "weight_kg"
  | "muscle_mass_kg"
  | "fat_mass_kg"
  | "body_fat_pct";

export interface BodyMetricConfig {
  key: BodyMetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  color: string;
  higherIsBetter: boolean | null; // true for muscle, false for fat/body_fat, null for neutral weight
}

export const BODY_METRIC_CONFIGS: BodyMetricConfig[] = [
  {
    key: "weight_kg",
    label: "Weight",
    shortLabel: "Weight",
    unit: "kg",
    color: "#38BDF8",
    higherIsBetter: false,
  },
  {
    key: "muscle_mass_kg",
    label: "Muscle Mass",
    shortLabel: "Muscle",
    unit: "kg",
    color: "#10B981",
    higherIsBetter: true,
  },
  {
    key: "fat_mass_kg",
    label: "Fat Mass",
    shortLabel: "Fat Mass",
    unit: "kg",
    color: "#F59E0B",
    higherIsBetter: false,
  },
  {
    key: "body_fat_pct",
    label: "Body Fat",
    shortLabel: "Fat %",
    unit: "%",
    color: "#FB7185",
    higherIsBetter: false,
  },
];
