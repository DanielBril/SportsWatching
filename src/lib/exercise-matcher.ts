import Fuse from "fuse.js";
import type { GymSet, Workout } from "@/types/fitness";

export interface PreviousExerciseRecord {
  name: string;
  normalizedName: string;
  performedAt: string;
  workoutId: string;
  workoutName: string | null;
  sets: Pick<GymSet, "set_number" | "reps" | "weight_kg">[];
  matchType: "exact" | "substring" | "fuzzy";
}

export interface ExerciseHistoryEntry {
  name: string;
  normalizedName: string;
  performedAt: string;
  workoutId: string;
  workoutName: string | null;
  sets: Pick<GymSet, "set_number" | "reps" | "weight_kg">[];
  occurrences: number;
}

export function normalizeExerciseName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Build a deduplicated index of the user's most recent record per distinct normalized exercise name,
 * optionally excluding a workout ID currently being edited.
 */
export function buildExerciseHistoryIndex(
  workouts: Workout[],
  excludeWorkoutId?: string
): ExerciseHistoryEntry[] {
  const sortedGym = [...workouts]
    .filter((w) => w.sport === "gym" && w.id !== excludeWorkoutId)
    .sort(
      (a, b) =>
        new Date(b.performed_at).getTime() - new Date(a.performed_at).getTime()
    );

  const byNormalized = new Map<string, ExerciseHistoryEntry>();

  for (const workout of sortedGym) {
    for (const ex of workout.exercises ?? []) {
      const normalized = normalizeExerciseName(ex.name);
      if (!normalized) continue;

      const existing = byNormalized.get(normalized);
      if (!existing) {
        const sortedSets = [...ex.sets]
          .sort((a, b) => a.set_number - b.set_number)
          .map((s) => ({
            set_number: s.set_number,
            reps: s.reps,
            weight_kg: s.weight_kg,
          }));

        // Prefer entries that actually have at least one logged set value,
        // otherwise keep it as fallback until an earlier workout with values is seen.
        byNormalized.set(normalized, {
          name: ex.name.trim(),
          normalizedName: normalized,
          performedAt: workout.performed_at,
          workoutId: workout.id,
          workoutName: workout.name,
          sets: sortedSets,
          occurrences: 1,
        });
      } else {
        existing.occurrences += 1;
        // If the most recent occurrence had zero logged numbers, hydrate from latest non-empty
        const existingHasNumbers = existing.sets.some(
          (s) => s.reps !== null || s.weight_kg !== null
        );
        if (!existingHasNumbers) {
          const candidateSets = [...ex.sets]
            .sort((a, b) => a.set_number - b.set_number)
            .map((s) => ({
              set_number: s.set_number,
              reps: s.reps,
              weight_kg: s.weight_kg,
            }));
          if (candidateSets.some((s) => s.reps !== null || s.weight_kg !== null)) {
            existing.sets = candidateSets;
            existing.performedAt = workout.performed_at;
            existing.workoutId = workout.id;
            existing.workoutName = workout.name;
          }
        }
      }
    }
  }

  return Array.from(byNormalized.values());
}

/**
 * Find the single best previous exercise record for inline ghost hints:
 * 1. Exact normalized match
 * 2. Strong substring / token match (preferring most recent)
 * 3. Fuse.js fuzzy match (handles typos & abbreviations like "incline db" -> "Incline Dumbbell Press")
 */
export function findPreviousExerciseRecord(
  query: string,
  history: ExerciseHistoryEntry[]
): PreviousExerciseRecord | null {
  const normalizedQuery = normalizeExerciseName(query);
  if (normalizedQuery.length < 2 || history.length === 0) return null;

  // 1. Exact match
  const exact = history.find((h) => h.normalizedName === normalizedQuery);
  if (exact) {
    return {
      name: exact.name,
      normalizedName: exact.normalizedName,
      performedAt: exact.performedAt,
      workoutId: exact.workoutId,
      workoutName: exact.workoutName,
      sets: exact.sets,
      matchType: "exact",
    };
  }

  // 2. Prefix or full-token substring match (most recent wins among matches)
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const substringCandidates = history.filter((h) => {
    if (
      h.normalizedName.includes(normalizedQuery) ||
      normalizedQuery.includes(h.normalizedName)
    ) {
      return true;
    }
    if (queryTokens.length >= 2) {
      return queryTokens.every((t) => h.normalizedName.includes(t));
    }
    return false;
  });

  if (substringCandidates.length > 0) {
    // Prefer startsWith, then shorter length delta, then most recent
    const ranked = [...substringCandidates].sort((a, b) => {
      const aStarts = a.normalizedName.startsWith(normalizedQuery) ? 1 : 0;
      const bStarts = b.normalizedName.startsWith(normalizedQuery) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      const aDelta = Math.abs(a.normalizedName.length - normalizedQuery.length);
      const bDelta = Math.abs(b.normalizedName.length - normalizedQuery.length);
      if (aDelta !== bDelta) return aDelta - bDelta;
      return (
        new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
      );
    });
    const best = ranked[0];
    return {
      name: best.name,
      normalizedName: best.normalizedName,
      performedAt: best.performedAt,
      workoutId: best.workoutId,
      workoutName: best.workoutName,
      sets: best.sets,
      matchType: "substring",
    };
  }

  // 3. Fuse.js fuzzy similarity
  const fuse = new Fuse(history, {
    keys: ["normalizedName", "name"],
    threshold: 0.42,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2,
  });

  const results = fuse.search(normalizedQuery);
  if (results.length > 0 && (results[0].score ?? 1) <= 0.42) {
    const best = results[0].item;
    return {
      name: best.name,
      normalizedName: best.normalizedName,
      performedAt: best.performedAt,
      workoutId: best.workoutId,
      workoutName: best.workoutName,
      sets: best.sets,
      matchType: "fuzzy",
    };
  }

  return null;
}

/**
 * Return autocomplete suggestions from previously logged exercises
 */
export function getExerciseSuggestions(
  query: string,
  history: ExerciseHistoryEntry[],
  limit = 6
): ExerciseHistoryEntry[] {
  const normalized = normalizeExerciseName(query);
  if (!normalized) {
    return history.slice(0, limit);
  }

  const fuse = new Fuse(history, {
    keys: ["normalizedName", "name"],
    threshold: 0.45,
    ignoreLocation: true,
  });

  const exactAndStarts = history.filter(
    (h) =>
      h.normalizedName === normalized ||
      h.normalizedName.startsWith(normalized) ||
      h.normalizedName.includes(normalized)
  );

  const fuzzy = fuse.search(normalized).map((r) => r.item);

  const seen = new Set<string>();
  const merged: ExerciseHistoryEntry[] = [];
  for (const item of [...exactAndStarts, ...fuzzy]) {
    if (!seen.has(item.normalizedName)) {
      seen.add(item.normalizedName);
      merged.push(item);
      if (merged.length >= limit) break;
    }
  }
  return merged;
}
