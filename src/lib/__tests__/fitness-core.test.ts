import { describe, expect, it } from "vitest";
import {
  extractDisplayUsername,
  normalizeUsername,
  usernameToSyntheticEmail,
  validateCredentials,
} from "@/lib/auth-helpers";
import {
  buildExerciseHistoryIndex,
  findPreviousExerciseRecord,
  getExerciseSuggestions,
  normalizeExerciseName,
} from "@/lib/exercise-matcher";
import {
  buildBodySnapshots,
  buildSportSeries,
  buildWeeklySummary,
  getDistinctGymExercises,
} from "@/lib/analytics";
import {
  estimate1RM,
  formatDistance,
  formatDuration,
  formatRunPaceFromSpeed,
  formatSwimPace,
  parseOptionalNumber,
} from "@/lib/utils";
import { normalizeSupabaseKey, normalizeSupabaseUrl } from "@/lib/supabase/env";
import type { BodyMetric, Workout } from "@/types/fitness";

describe("supabase env normalization", () => {
  it("strips accidental /rest/v1 or /auth/v1 suffixes and whitespace", () => {
    expect(
      normalizeSupabaseUrl(" https://abc123.supabase.co/rest/v1/ ")
    ).toBe("https://abc123.supabase.co");
    expect(
      normalizeSupabaseUrl("https://abc123.supabase.co/auth/v1")
    ).toBe("https://abc123.supabase.co");
    expect(normalizeSupabaseUrl('"https://abc123.supabase.co/"')).toBe(
      "https://abc123.supabase.co"
    );
    expect(normalizeSupabaseKey("  sb_publishable_123  ")).toBe(
      "sb_publishable_123"
    );
  });
});

describe("auth-helpers", () => {
  it("maps usernames cleanly to synthetic emails", () => {
    expect(normalizeUsername("  Daniel Bril! ")).toBe("daniel.bril");
    expect(usernameToSyntheticEmail("Daniel")).toBe("daniel@fitness.local");
    expect(extractDisplayUsername("daniel@fitness.local", "Daniel")).toBe(
      "Daniel"
    );
    expect(extractDisplayUsername("daniel@fitness.local", null)).toBe("daniel");
  });

  it("validates minimum length for username and password", () => {
    expect(validateCredentials("a", "123456")).not.toBeNull();
    expect(validateCredentials("dan", "123")).not.toBeNull();
    expect(validateCredentials("dan", "secret123")).toBeNull();
  });
});

describe("utils & formatting", () => {
  it("parses optional numbers flexibly and returns null when empty", () => {
    expect(parseOptionalNumber("")).toBeNull();
    expect(parseOptionalNumber("   ")).toBeNull();
    expect(parseOptionalNumber("82,5")).toBe(82.5);
    expect(parseOptionalNumber("60")).toBe(60);
    expect(parseOptionalNumber("-5")).toBeNull();
  });

  it("formats durations, distances, swim pace, and run pace accurately", () => {
    expect(formatDuration(2700)).toBe("45m");
    expect(formatDuration(3900)).toBe("1h 05m");
    expect(formatDuration(185)).toBe("3m 05s");
    expect(formatDistance(5200, "km")).toBe("5.2 km");
    expect(formatDistance(1500, "m")).toBe("1,500 m");
    expect(formatSwimPace(125)).toBe("2:05 /100m");
    expect(formatRunPaceFromSpeed(12)).toBe("5:00 /km");
  });

  it("computes Epley 1RM accurately", () => {
    expect(estimate1RM(60, 10)).toBe(80);
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(null, 10)).toBeNull();
  });
});

const SAMPLE_WORKOUTS: Workout[] = [
  {
    id: "w-1",
    user_id: "u-1",
    sport: "gym",
    performed_at: "2026-11-25T07:30:00.000Z", // Wed
    name: "Push Day",
    duration_seconds: 3000, // 50m
    description: null,
    distance_meters: null,
    calories: null,
    avg_heart_rate: null,
    avg_speed_kmh: null,
    avg_pace_sec_100m: null,
    avg_swolf: null,
    created_at: "2026-11-25T08:20:00.000Z",
    exercises: [
      {
        id: "ex-1",
        workout_id: "w-1",
        name: "Barbell Bench Press",
        normalized_name: "barbell bench press",
        order_index: 0,
        superset_group_id: null,
        notes: null,
        sets: [
          { id: "s1", exercise_id: "ex-1", set_number: 1, reps: 10, weight_kg: 65, completed: true },
          { id: "s2", exercise_id: "ex-1", set_number: 2, reps: 8, weight_kg: 70, completed: true },
        ],
      },
      {
        id: "ex-2",
        workout_id: "w-1",
        name: "Incline Dumbbell Press",
        normalized_name: "incline dumbbell press",
        order_index: 1,
        superset_group_id: null,
        notes: null,
        sets: [
          { id: "s3", exercise_id: "ex-2", set_number: 1, reps: 10, weight_kg: 28, completed: true },
        ],
      },
    ],
  },
  {
    id: "w-2",
    user_id: "u-1",
    sport: "gym",
    performed_at: "2026-11-18T07:30:00.000Z", // Last Wed
    name: "Push Day",
    duration_seconds: 2700, // 45m
    description: null,
    distance_meters: null,
    calories: null,
    avg_heart_rate: null,
    avg_speed_kmh: null,
    avg_pace_sec_100m: null,
    avg_swolf: null,
    created_at: "2026-11-18T08:15:00.000Z",
    exercises: [
      {
        id: "ex-3",
        workout_id: "w-2",
        name: "Barbell Bench Press",
        normalized_name: "barbell bench press",
        order_index: 0,
        superset_group_id: null,
        notes: null,
        sets: [
          { id: "s4", exercise_id: "ex-3", set_number: 1, reps: 10, weight_kg: 60, completed: true },
          { id: "s5", exercise_id: "ex-3", set_number: 2, reps: 10, weight_kg: 60, completed: true },
        ],
      },
    ],
  },
  {
    id: "w-3",
    user_id: "u-1",
    sport: "running",
    performed_at: "2026-11-26T07:00:00.000Z", // Thu
    name: "5K Run",
    duration_seconds: 1800, // 30m
    description: null,
    distance_meters: 5000,
    calories: null,
    avg_heart_rate: 155,
    avg_speed_kmh: 10.0,
    avg_pace_sec_100m: null,
    avg_swolf: null,
    created_at: "2026-11-26T07:30:00.000Z",
  },
  {
    id: "w-4",
    user_id: "u-1",
    sport: "swimming",
    performed_at: "2026-11-27T07:00:00.000Z", // Fri
    name: "Pool Laps",
    duration_seconds: 2100, // 35m
    description: null,
    distance_meters: 1500,
    calories: null,
    avg_heart_rate: 138,
    avg_speed_kmh: null,
    avg_pace_sec_100m: 124,
    avg_swolf: 39,
    created_at: "2026-11-27T07:35:00.000Z",
  },
];

describe("exercise-matcher (previous record inline hints)", () => {
  it("normalizes extra whitespace and case", () => {
    expect(normalizeExerciseName("  Bench   Press ")).toBe("bench press");
  });

  it("matches exact, substring, and fuzzy queries and returns most recent sets", () => {
    const index = buildExerciseHistoryIndex(SAMPLE_WORKOUTS);

    const exact = findPreviousExerciseRecord("Barbell Bench Press", index);
    expect(exact?.matchType).toBe("exact");
    expect(exact?.sets[0].weight_kg).toBe(65); // Most recent (Nov 25, not Nov 18)

    const sub = findPreviousExerciseRecord("bench", index);
    expect(sub?.name).toBe("Barbell Bench Press");
    expect(sub?.sets[1].weight_kg).toBe(70);

    const fuzzy = findPreviousExerciseRecord("Incline Dumbell Prss", index);
    expect(fuzzy?.name).toBe("Incline Dumbbell Press");
    expect(fuzzy?.sets[0].weight_kg).toBe(28);
  });

  it("excludes the workout being edited when indexing history", () => {
    const index = buildExerciseHistoryIndex(SAMPLE_WORKOUTS, "w-1");
    const hit = findPreviousExerciseRecord("bench", index);
    expect(hit?.workoutId).toBe("w-2");
    expect(hit?.sets[0].weight_kg).toBe(60);
  });

  it("provides autocomplete suggestions", () => {
    const index = buildExerciseHistoryIndex(SAMPLE_WORKOUTS);
    const suggestions = getExerciseSuggestions("press", index);
    expect(suggestions.length).toBe(2);
  });
});

describe("analytics (weekly chart, per-sport series, body snapshots)", () => {
  it("builds Mon-Sun weekly summary accurately", () => {
    const refNow = new Date("2026-11-27T12:00:00.000Z"); // Friday Nov 27, 2026
    const thisWeek = buildWeeklySummary(SAMPLE_WORKOUTS, 0, refNow);

    expect(thisWeek.isCurrentWeek).toBe(true);
    expect(thisWeek.days).toHaveLength(7);
    expect(thisWeek.totalSessions).toBe(3);
    expect(thisWeek.activeDays).toBe(3);
    expect(thisWeek.totalDurationSeconds).toBe(3000 + 1800 + 2100);

    const lastWeek = buildWeeklySummary(SAMPLE_WORKOUTS, -1, refNow);
    expect(lastWeek.label).toBe("Last Week");
    expect(lastWeek.totalSessions).toBe(1);
  });

  it("extracts distinct gym exercises and computes max weight, 1RM, volume, and duration series", () => {
    const exercises = getDistinctGymExercises(SAMPLE_WORKOUTS);
    expect(exercises[0].normalizedName).toBe("barbell bench press");
    expect(exercises[0].count).toBe(2);

    const refNow = new Date("2026-11-27T12:00:00.000Z");
    const maxWeightSeries = buildSportSeries(
      SAMPLE_WORKOUTS,
      "gym",
      "max_weight",
      "1M",
      "barbell bench press",
      refNow
    );
    expect(maxWeightSeries.map((p) => p.value)).toEqual([60, 70]);

    const volSeries = buildSportSeries(
      SAMPLE_WORKOUTS,
      "gym",
      "total_volume",
      "1M",
      "barbell bench press",
      refNow
    );
    expect(volSeries.map((p) => p.value)).toEqual([1200, 1210]);

    const swimPaceSeries = buildSportSeries(
      SAMPLE_WORKOUTS,
      "swimming",
      "avg_pace_sec_100m",
      "ALL",
      null,
      refNow
    );
    expect(swimPaceSeries[0].value).toBe(124);
  });

  it("computes latest body snapshot deltas vs previous entry and ~30 days ago", () => {
    const now = new Date("2026-11-27T12:00:00.000Z");
    const metrics: BodyMetric[] = [
      {
        id: "b1",
        user_id: "u1",
        recorded_at: "2026-11-27T07:00:00.000Z",
        weight_kg: 82.0,
        muscle_mass_kg: 38.5,
        fat_mass_kg: 16.5,
        body_fat_pct: 20.1,
        notes: null,
        created_at: "2026-11-27T07:00:00.000Z",
      },
      {
        id: "b2",
        user_id: "u1",
        recorded_at: "2026-11-22T07:00:00.000Z",
        weight_kg: 82.5,
        muscle_mass_kg: 38.3,
        fat_mass_kg: 17.0,
        body_fat_pct: 20.6,
        notes: null,
        created_at: "2026-11-22T07:00:00.000Z",
      },
      {
        id: "b3",
        user_id: "u1",
        recorded_at: "2026-10-28T07:00:00.000Z",
        weight_kg: 84.2,
        muscle_mass_kg: 37.9,
        fat_mass_kg: 18.8,
        body_fat_pct: 22.3,
        notes: null,
        created_at: "2026-10-28T07:00:00.000Z",
      },
    ];

    const snaps = buildBodySnapshots(metrics, now);
    expect(snaps.weight_kg.latestValue).toBe(82.0);
    expect(snaps.weight_kg.deltaFromPrev).toBe(-0.5);
    expect(snaps.weight_kg.deltaFrom30d).toBe(-2.2);
    expect(snaps.muscle_mass_kg.deltaFrom30d).toBe(0.6);
  });
});
