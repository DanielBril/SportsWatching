import type {
  BodyMetric,
  BodyMetricKey,
  SportType,
  TimeRange,
  Workout,
} from "@/types/fitness";
import {
  calculateExerciseVolume,
  estimate1RM,
  formatShortDate,
} from "@/lib/utils";
import { normalizeExerciseName } from "@/lib/exercise-matcher";

export interface WeeklyDayBucket {
  dateKey: string; // YYYY-MM-DD
  dayLabel: string; // Mon, Tue, ...
  dateShort: string; // Nov 23
  isToday: boolean;
  // Duration in minutes per sport (with minimum visual floor handled separately if needed)
  gym: number;
  running: number;
  swimming: number;
  walking: number;
  // Session counts per sport
  gymSessions: number;
  runningSessions: number;
  swimmingSessions: number;
  walkingSessions: number;
  totalMinutes: number;
  totalSessions: number;
}

export interface WeeklySummary {
  weekStart: Date;
  weekEnd: Date;
  label: string;
  isCurrentWeek: boolean;
  days: WeeklyDayBucket[];
  totalSessions: number;
  totalDurationSeconds: number;
  activeDays: number;
}

function getMondayOfWeek(reference: Date): Date {
  const d = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate()
  );
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Aggregate workouts into a Mon-Sun weekly breakdown for the Weekly Activity Graph.
 * weekOffset: 0 = current week, -1 = last week, -2 = 2 weeks ago, etc.
 */
export function buildWeeklySummary(
  workouts: Workout[],
  weekOffset = 0,
  now: Date = new Date()
): WeeklySummary {
  const currentMonday = getMondayOfWeek(now);
  const weekStart = new Date(currentMonday);
  weekStart.setDate(currentMonday.getDate() + weekOffset * 7);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const todayKey = toLocalDateKey(now);
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const buckets = new Map<string, WeeklyDayBucket>();
  const orderedDays: WeeklyDayBucket[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const key = toLocalDateKey(d);
    const bucket: WeeklyDayBucket = {
      dateKey: key,
      dayLabel: dayNames[i],
      dateShort: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      isToday: key === todayKey,
      gym: 0,
      running: 0,
      swimming: 0,
      walking: 0,
      gymSessions: 0,
      runningSessions: 0,
      swimmingSessions: 0,
      walkingSessions: 0,
      totalMinutes: 0,
      totalSessions: 0,
    };
    buckets.set(key, bucket);
    orderedDays.push(bucket);
  }

  let totalSessions = 0;
  let totalDurationSeconds = 0;

  for (const w of workouts) {
    const dt = new Date(w.performed_at);
    const key = toLocalDateKey(dt);
    const bucket = buckets.get(key);
    if (!bucket) continue;

    const mins = w.duration_seconds ? Math.round(w.duration_seconds / 60) : 0;
    bucket[w.sport] += mins;
    bucket[`${w.sport}Sessions`] += 1;
    bucket.totalMinutes += mins;
    bucket.totalSessions += 1;
    totalSessions += 1;
    totalDurationSeconds += w.duration_seconds ?? 0;
  }

  const activeDays = orderedDays.filter((d) => d.totalSessions > 0).length;

  const startStr = weekStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const endStr = weekEnd.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  const label =
    weekOffset === 0
      ? "This Week"
      : weekOffset === -1
      ? "Last Week"
      : `${startStr} – ${endStr}`;

  return {
    weekStart,
    weekEnd,
    label,
    isCurrentWeek: weekOffset === 0,
    days: orderedDays,
    totalSessions,
    totalDurationSeconds,
    activeDays,
  };
}

export function getCutoffDateForRange(
  range: TimeRange,
  now: Date = new Date()
): Date | null {
  if (range === "ALL") return null;
  const cutoff = new Date(now);
  if (range === "1M") cutoff.setMonth(cutoff.getMonth() - 1);
  if (range === "3M") cutoff.setMonth(cutoff.getMonth() - 3);
  if (range === "6M") cutoff.setMonth(cutoff.getMonth() - 6);
  return cutoff;
}

export interface ChartPoint {
  date: string; // ISO
  label: string; // e.g. "Nov 23"
  value: number;
  workoutId: string;
  subtitle?: string;
}

export type WalkingMetric = "distance_km" | "duration_min" | "calories";
export type RunningMetric =
  | "distance_km"
  | "duration_min"
  | "avg_speed_kmh"
  | "avg_heart_rate";
export type SwimmingMetric =
  | "distance_m"
  | "duration_min"
  | "avg_pace_sec_100m"
  | "avg_swolf"
  | "avg_heart_rate";
export type GymMetric =
  | "max_weight"
  | "est_1rm"
  | "total_volume"
  | "workout_duration";

export type SportMetricKey =
  | WalkingMetric
  | RunningMetric
  | SwimmingMetric
  | GymMetric;

export interface MetricOption {
  key: SportMetricKey;
  label: string;
  unit: string;
  lowerIsBetter?: boolean;
  isPace?: boolean;
}

export const SPORT_METRIC_OPTIONS: Record<SportType, MetricOption[]> = {
  gym: [
    { key: "max_weight", label: "Max Weight", unit: "kg" },
    { key: "est_1rm", label: "Est. 1RM", unit: "kg" },
    { key: "total_volume", label: "Volume", unit: "kg" },
    { key: "workout_duration", label: "Workout Duration", unit: "min" },
  ],
  running: [
    { key: "distance_km", label: "Distance", unit: "km" },
    { key: "duration_min", label: "Duration", unit: "min" },
    { key: "avg_speed_kmh", label: "Avg Speed", unit: "km/h" },
    { key: "avg_heart_rate", label: "Avg HR", unit: "bpm", lowerIsBetter: true },
  ],
  swimming: [
    { key: "distance_m", label: "Distance", unit: "m" },
    { key: "duration_min", label: "Duration", unit: "min" },
    {
      key: "avg_pace_sec_100m",
      label: "Avg Pace",
      unit: "/100m",
      lowerIsBetter: true,
      isPace: true,
    },
    { key: "avg_swolf", label: "Avg SWOLF", unit: "", lowerIsBetter: true },
    { key: "avg_heart_rate", label: "Avg HR", unit: "bpm", lowerIsBetter: true },
  ],
  walking: [
    { key: "distance_km", label: "Distance", unit: "km" },
    { key: "duration_min", label: "Duration", unit: "min" },
    { key: "calories", label: "Calories", unit: "kcal" },
  ],
};

/**
 * Extract all distinct gym exercises sorted by most recently logged
 */
export function getDistinctGymExercises(
  workouts: Workout[]
): { normalizedName: string; displayName: string; count: number }[] {
  const sorted = [...workouts]
    .filter((w) => w.sport === "gym")
    .sort(
      (a, b) =>
        new Date(b.performed_at).getTime() - new Date(a.performed_at).getTime()
    );

  const map = new Map<
    string,
    { normalizedName: string; displayName: string; count: number }
  >();

  for (const w of sorted) {
    for (const ex of w.exercises ?? []) {
      const norm = normalizeExerciseName(ex.name);
      if (!norm) continue;
      const existing = map.get(norm);
      if (!existing) {
        map.set(norm, {
          normalizedName: norm,
          displayName: ex.name.trim(),
          count: 1,
        });
      } else {
        existing.count += 1;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

/**
 * Build chronological chart points for a sport + metric + time range (+ optional gym exercise)
 */
export function buildSportSeries(
  workouts: Workout[],
  sport: SportType,
  metric: SportMetricKey,
  range: TimeRange,
  gymExerciseNormalized?: string | null,
  now: Date = new Date()
): ChartPoint[] {
  const cutoff = getCutoffDateForRange(range, now);

  const filtered = [...workouts]
    .filter((w) => {
      if (w.sport !== sport) return false;
      if (cutoff && new Date(w.performed_at) < cutoff) return false;
      return true;
    })
    .sort(
      (a, b) =>
        new Date(a.performed_at).getTime() - new Date(b.performed_at).getTime()
    );

  const points: ChartPoint[] = [];

  for (const w of filtered) {
    let val: number | null = null;
    let subtitle: string | undefined = w.name ?? undefined;

    if (sport === "gym") {
      if (metric === "workout_duration") {
        val =
          w.duration_seconds !== null && w.duration_seconds > 0
            ? Number((w.duration_seconds / 60).toFixed(1))
            : null;
      } else if (gymExerciseNormalized) {
        const matched = (w.exercises ?? []).filter(
          (ex) => normalizeExerciseName(ex.name) === gymExerciseNormalized
        );
        if (matched.length > 0) {
          const allSets = matched.flatMap((m) => m.sets);
          if (metric === "max_weight") {
            const weights = allSets
              .map((s) => s.weight_kg)
              .filter((x): x is number => x !== null && x > 0);
            val = weights.length > 0 ? Math.max(...weights) : null;
          } else if (metric === "est_1rm") {
            const estimates = allSets
              .map((s) => estimate1RM(s.weight_kg, s.reps))
              .filter((x): x is number => x !== null && x > 0);
            val = estimates.length > 0 ? Math.max(...estimates) : null;
          } else if (metric === "total_volume") {
            const vol = calculateExerciseVolume(allSets);
            val = vol > 0 ? Math.round(vol) : null;
          }
          subtitle = `${allSets.length} sets`;
        }
      }
    } else {
      switch (metric) {
        case "distance_km":
          val =
            w.distance_meters !== null && w.distance_meters > 0
              ? Number((w.distance_meters / 1000).toFixed(2))
              : null;
          break;
        case "distance_m":
          val =
            w.distance_meters !== null && w.distance_meters > 0
              ? Math.round(w.distance_meters)
              : null;
          break;
        case "duration_min":
          val =
            w.duration_seconds !== null && w.duration_seconds > 0
              ? Number((w.duration_seconds / 60).toFixed(1))
              : null;
          break;
        case "calories":
          val = w.calories !== null && w.calories > 0 ? w.calories : null;
          break;
        case "avg_speed_kmh":
          val =
            w.avg_speed_kmh !== null && w.avg_speed_kmh > 0
              ? Number(w.avg_speed_kmh.toFixed(2))
              : null;
          break;
        case "avg_heart_rate":
          val =
            w.avg_heart_rate !== null && w.avg_heart_rate > 0
              ? w.avg_heart_rate
              : null;
          break;
        case "avg_pace_sec_100m":
          val =
            w.avg_pace_sec_100m !== null && w.avg_pace_sec_100m > 0
              ? w.avg_pace_sec_100m
              : null;
          break;
        case "avg_swolf":
          val =
            w.avg_swolf !== null && w.avg_swolf > 0
              ? Number(w.avg_swolf.toFixed(1))
              : null;
          break;
      }
    }

    if (val !== null) {
      points.push({
        date: w.performed_at,
        label: formatShortDate(w.performed_at),
        value: val,
        workoutId: w.id,
        subtitle,
      });
    }
  }

  return points;
}

export interface BodySnapshotStat {
  key: BodyMetricKey;
  latestValue: number | null;
  latestDate: string | null;
  deltaFromPrev: number | null;
  deltaFrom30d: number | null;
}

/**
 * Compute latest value, delta vs previous reading, and delta vs ~30 days ago for each body metric
 */
export function buildBodySnapshots(
  metrics: BodyMetric[],
  now: Date = new Date()
): Record<BodyMetricKey, BodySnapshotStat> {
  const sorted = [...metrics].sort(
    (a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
  );

  const keys: BodyMetricKey[] = [
    "weight_kg",
    "muscle_mass_kg",
    "fat_mass_kg",
    "body_fat_pct",
  ];
  const result = {} as Record<BodyMetricKey, BodySnapshotStat>;

  const target30dMs = now.getTime() - 30 * 86_400_000;

  for (const key of keys) {
    const withValue = sorted.filter(
      (m) => m[key] !== null && m[key] !== undefined
    );
    if (withValue.length === 0) {
      result[key] = {
        key,
        latestValue: null,
        latestDate: null,
        deltaFromPrev: null,
        deltaFrom30d: null,
      };
      continue;
    }

    const latest = withValue[0];
    const latestVal = latest[key] as number;
    const prev = withValue[1];
    const deltaFromPrev =
      prev && prev[key] !== null
        ? Number((latestVal - (prev[key] as number)).toFixed(1))
        : null;

    // Find entry closest to 30 days ago (at least 7 days older than latest if available)
    const olderEntries = withValue.slice(1).filter((m) => {
      const diffDays =
        (new Date(latest.recorded_at).getTime() -
          new Date(m.recorded_at).getTime()) /
        86_400_000;
      return diffDays >= 7;
    });

    let ref30d: BodyMetric | null = null;
    if (olderEntries.length > 0) {
      ref30d = olderEntries.reduce((closest, cur) => {
        const curDiff = Math.abs(new Date(cur.recorded_at).getTime() - target30dMs);
        const bestDiff = Math.abs(
          new Date(closest.recorded_at).getTime() - target30dMs
        );
        return curDiff < bestDiff ? cur : closest;
      });
    }

    const deltaFrom30d =
      ref30d && ref30d[key] !== null
        ? Number((latestVal - (ref30d[key] as number)).toFixed(1))
        : null;

    result[key] = {
      key,
      latestValue: latestVal,
      latestDate: latest.recorded_at,
      deltaFromPrev,
      deltaFrom30d,
    };
  }

  return result;
}
