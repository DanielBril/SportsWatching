import type {
  BodyMetric,
  BodyMetricInput,
  GymExercise,
  GymSet,
  Workout,
  WorkoutInput,
} from "@/types/fitness";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { normalizeExerciseName } from "@/lib/exercise-matcher";
import { generateId } from "@/lib/utils";
import { createDemoSeedData } from "@/lib/demo-seed";

const DEMO_WORKOUTS_KEY = "sw_preview_workouts_v1";
const DEMO_BODY_KEY = "sw_preview_body_v1";

interface RawSupabaseGymSet {
  id: string;
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | string | null;
  completed: boolean;
}

interface RawSupabaseGymExercise {
  id: string;
  workout_id: string;
  name: string;
  normalized_name: string;
  order_index: number;
  superset_group_id: string | null;
  notes: string | null;
  gym_sets?: RawSupabaseGymSet[];
}

interface RawSupabaseWorkout {
  id: string;
  user_id: string;
  sport: Workout["sport"];
  performed_at: string;
  name: string | null;
  duration_seconds: number | null;
  description: string | null;
  distance_meters: number | string | null;
  calories: number | null;
  avg_heart_rate: number | null;
  avg_speed_kmh: number | string | null;
  avg_pace_sec_100m: number | null;
  avg_swolf: number | string | null;
  created_at: string;
  gym_exercises?: RawSupabaseGymExercise[];
}

interface RawSupabaseBodyMetric {
  id: string;
  user_id: string;
  recorded_at: string;
  weight_kg: number | string | null;
  muscle_mass_kg: number | string | null;
  fat_mass_kg: number | string | null;
  body_fat_pct: number | string | null;
  notes: string | null;
  created_at: string;
}

function toNum(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function hydrateWorkout(raw: RawSupabaseWorkout): Workout {
  const exercises: GymExercise[] | undefined = raw.gym_exercises
    ? [...raw.gym_exercises]
        .sort((a, b) => a.order_index - b.order_index)
        .map((ex) => ({
          id: ex.id,
          workout_id: ex.workout_id,
          name: ex.name,
          normalized_name: ex.normalized_name,
          order_index: ex.order_index,
          superset_group_id: ex.superset_group_id,
          notes: ex.notes,
          sets: [...(ex.gym_sets ?? [])]
            .sort((a, b) => a.set_number - b.set_number)
            .map((s) => ({
              id: s.id,
              exercise_id: s.exercise_id,
              set_number: s.set_number,
              reps: s.reps,
              weight_kg: toNum(s.weight_kg),
              completed: Boolean(s.completed),
            })),
        }))
    : undefined;

  return {
    id: raw.id,
    user_id: raw.user_id,
    sport: raw.sport,
    performed_at: raw.performed_at,
    name: raw.name,
    duration_seconds: raw.duration_seconds,
    description: raw.description,
    distance_meters: toNum(raw.distance_meters),
    calories: raw.calories,
    avg_heart_rate: raw.avg_heart_rate,
    avg_speed_kmh: toNum(raw.avg_speed_kmh),
    avg_pace_sec_100m: raw.avg_pace_sec_100m,
    avg_swolf: toNum(raw.avg_swolf),
    created_at: raw.created_at,
    exercises,
  };
}

function hydrateBodyMetric(raw: RawSupabaseBodyMetric): BodyMetric {
  return {
    id: raw.id,
    user_id: raw.user_id,
    recorded_at: raw.recorded_at,
    weight_kg: toNum(raw.weight_kg),
    muscle_mass_kg: toNum(raw.muscle_mass_kg),
    fat_mass_kg: toNum(raw.fat_mass_kg),
    body_fat_pct: toNum(raw.body_fat_pct),
    notes: raw.notes,
    created_at: raw.created_at,
  };
}

function loadDemoStore(): { workouts: Workout[]; bodyMetrics: BodyMetric[] } {
  if (typeof window === "undefined") {
    return createDemoSeedData();
  }
  try {
    const rawW = window.localStorage.getItem(DEMO_WORKOUTS_KEY);
    const rawB = window.localStorage.getItem(DEMO_BODY_KEY);
    if (rawW && rawB) {
      return {
        workouts: JSON.parse(rawW) as Workout[],
        bodyMetrics: JSON.parse(rawB) as BodyMetric[],
      };
    }
  } catch {
    // fall through to seed
  }
  const seed = createDemoSeedData();
  saveDemoWorkouts(seed.workouts);
  saveDemoBodyMetrics(seed.bodyMetrics);
  return seed;
}

function saveDemoWorkouts(workouts: Workout[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_WORKOUTS_KEY, JSON.stringify(workouts));
  } catch {
    // ignore storage quota errors
  }
}

function saveDemoBodyMetrics(metrics: BodyMetric[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_BODY_KEY, JSON.stringify(metrics));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Clean exercise list before persistence: drop completely empty placeholder rows,
 * preserve any row with a name or at least one logged rep/weight value.
 */
function prepareGymExercises(
  workoutId: string,
  exercises: WorkoutInput["exercises"]
): GymExercise[] {
  if (!exercises || exercises.length === 0) return [];
  const kept = exercises.filter((ex) => {
    const hasName = ex.name.trim().length > 0;
    const hasAnySetData = ex.sets.some(
      (s) => s.reps !== null || s.weight_kg !== null
    );
    return hasName || hasAnySetData;
  });

  return kept.map((ex, index) => {
    const exerciseId = generateId();
    const displayName = ex.name.trim() || `Exercise ${index + 1}`;
    const sets: GymSet[] = ex.sets.map((s, sIdx) => ({
      id: generateId(),
      exercise_id: exerciseId,
      set_number: sIdx + 1,
      reps: s.reps ?? null,
      weight_kg: s.weight_kg ?? null,
      completed: s.completed ?? true,
    }));

    return {
      id: exerciseId,
      workout_id: workoutId,
      name: displayName,
      normalized_name: normalizeExerciseName(displayName),
      order_index: index,
      superset_group_id: ex.superset_group_id ?? null,
      notes: ex.notes?.trim() ? ex.notes.trim() : null,
      sets,
    };
  });
}

export async function fetchAllData(isDemoMode: boolean): Promise<{
  workouts: Workout[];
  bodyMetrics: BodyMetric[];
}> {
  if (isDemoMode) {
    const data = loadDemoStore();
    return {
      workouts: [...data.workouts].sort(
        (a, b) =>
          new Date(b.performed_at).getTime() -
          new Date(a.performed_at).getTime()
      ),
      bodyMetrics: [...data.bodyMetrics].sort(
        (a, b) =>
          new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
      ),
    };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const [workoutsRes, bodyRes] = await Promise.all([
    supabase
      .from("workouts")
      .select(
        `
        *,
        gym_exercises (
          *,
          gym_sets (*)
        )
      `
      )
      .order("performed_at", { ascending: false }),
    supabase
      .from("body_metrics")
      .select("*")
      .order("recorded_at", { ascending: false }),
  ]);

  if (workoutsRes.error) throw workoutsRes.error;
  if (bodyRes.error) throw bodyRes.error;

  return {
    workouts: (workoutsRes.data as RawSupabaseWorkout[]).map(hydrateWorkout),
    bodyMetrics: (bodyRes.data as RawSupabaseBodyMetric[]).map(
      hydrateBodyMetric
    ),
  };
}

export async function saveWorkout(
  input: WorkoutInput,
  userId: string,
  isDemoMode: boolean
): Promise<Workout> {
  const isUpdate = Boolean(input.id);

  if (isDemoMode) {
    const store = loadDemoStore();
    const id = input.id ?? generateId();
    const nowIso = new Date().toISOString();
    const exercises =
      input.sport === "gym"
        ? prepareGymExercises(id, input.exercises)
        : undefined;

    const record: Workout = {
      id,
      user_id: userId,
      sport: input.sport,
      performed_at: input.performed_at || nowIso,
      name: input.name?.trim() ? input.name.trim() : null,
      duration_seconds: input.duration_seconds ?? null,
      description: input.description?.trim() ? input.description.trim() : null,
      distance_meters: input.distance_meters ?? null,
      calories: input.calories ?? null,
      avg_heart_rate: input.avg_heart_rate ?? null,
      avg_speed_kmh: input.avg_speed_kmh ?? null,
      avg_pace_sec_100m: input.avg_pace_sec_100m ?? null,
      avg_swolf: input.avg_swolf ?? null,
      created_at: nowIso,
      exercises,
    };

    const nextWorkouts = isUpdate
      ? store.workouts.map((w) => (w.id === id ? record : w))
      : [record, ...store.workouts];
    saveDemoWorkouts(nextWorkouts);
    return record;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const payload = {
    user_id: userId,
    sport: input.sport,
    performed_at: input.performed_at || new Date().toISOString(),
    name: input.name?.trim() ? input.name.trim() : null,
    duration_seconds: input.duration_seconds ?? null,
    description: input.description?.trim() ? input.description.trim() : null,
    distance_meters: input.distance_meters ?? null,
    calories: input.calories ?? null,
    avg_heart_rate: input.avg_heart_rate ?? null,
    avg_speed_kmh: input.avg_speed_kmh ?? null,
    avg_pace_sec_100m: input.avg_pace_sec_100m ?? null,
    avg_swolf: input.avg_swolf ?? null,
  };

  let savedWorkoutRow: RawSupabaseWorkout;

  if (isUpdate && input.id) {
    const { data, error } = await supabase
      .from("workouts")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error) throw error;
    savedWorkoutRow = data as RawSupabaseWorkout;

    if (input.sport === "gym") {
      // Replace gym exercises & sets atomically enough for single-user updates
      const { error: delErr } = await supabase
        .from("gym_exercises")
        .delete()
        .eq("workout_id", savedWorkoutRow.id);
      if (delErr) throw delErr;
    }
  } else {
    const { data, error } = await supabase
      .from("workouts")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw error;
    savedWorkoutRow = data as RawSupabaseWorkout;
  }

  let hydratedExercises: GymExercise[] | undefined = undefined;

  if (input.sport === "gym") {
    hydratedExercises = prepareGymExercises(
      savedWorkoutRow.id,
      input.exercises
    );

    if (hydratedExercises.length > 0) {
      const exerciseRows = hydratedExercises.map((ex) => ({
        id: ex.id,
        workout_id: savedWorkoutRow.id,
        name: ex.name,
        normalized_name: ex.normalized_name,
        order_index: ex.order_index,
        superset_group_id: ex.superset_group_id,
        notes: ex.notes,
      }));

      const { error: exErr } = await supabase
        .from("gym_exercises")
        .insert(exerciseRows);
      if (exErr) throw exErr;

      const setRows = hydratedExercises.flatMap((ex) =>
        ex.sets.map((s) => ({
          id: s.id,
          exercise_id: ex.id,
          set_number: s.set_number,
          reps: s.reps,
          weight_kg: s.weight_kg,
          completed: s.completed,
        }))
      );

      if (setRows.length > 0) {
        const { error: setErr } = await supabase
          .from("gym_sets")
          .insert(setRows);
        if (setErr) throw setErr;
      }
    }
  }

  const hydrated = hydrateWorkout(savedWorkoutRow);
  hydrated.exercises = hydratedExercises;
  return hydrated;
}

export async function deleteWorkout(
  workoutId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode) {
    const store = loadDemoStore();
    saveDemoWorkouts(store.workouts.filter((w) => w.id !== workoutId));
    return;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase
    .from("workouts")
    .delete()
    .eq("id", workoutId);
  if (error) throw error;
}

export async function saveBodyMetric(
  input: BodyMetricInput,
  userId: string,
  isDemoMode: boolean
): Promise<BodyMetric> {
  const isUpdate = Boolean(input.id);

  if (isDemoMode) {
    const store = loadDemoStore();
    const id = input.id ?? generateId();
    const nowIso = new Date().toISOString();
    const record: BodyMetric = {
      id,
      user_id: userId,
      recorded_at: input.recorded_at || nowIso,
      weight_kg: input.weight_kg ?? null,
      muscle_mass_kg: input.muscle_mass_kg ?? null,
      fat_mass_kg: input.fat_mass_kg ?? null,
      body_fat_pct: input.body_fat_pct ?? null,
      notes: input.notes?.trim() ? input.notes.trim() : null,
      created_at: nowIso,
    };

    const next = isUpdate
      ? store.bodyMetrics.map((m) => (m.id === id ? record : m))
      : [record, ...store.bodyMetrics];
    saveDemoBodyMetrics(next);
    return record;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const payload = {
    user_id: userId,
    recorded_at: input.recorded_at || new Date().toISOString(),
    weight_kg: input.weight_kg ?? null,
    muscle_mass_kg: input.muscle_mass_kg ?? null,
    fat_mass_kg: input.fat_mass_kg ?? null,
    body_fat_pct: input.body_fat_pct ?? null,
    notes: input.notes?.trim() ? input.notes.trim() : null,
  };

  if (isUpdate && input.id) {
    const { data, error } = await supabase
      .from("body_metrics")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error) throw error;
    return hydrateBodyMetric(data as RawSupabaseBodyMetric);
  }

  const { data, error } = await supabase
    .from("body_metrics")
    .insert(payload)
    .select("*")
    .single();
  if (error) throw error;
  return hydrateBodyMetric(data as RawSupabaseBodyMetric);
}

export async function deleteBodyMetric(
  metricId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode) {
    const store = loadDemoStore();
    saveDemoBodyMetrics(store.bodyMetrics.filter((m) => m.id !== metricId));
    return;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase
    .from("body_metrics")
    .delete()
    .eq("id", metricId);
  if (error) throw error;
}
