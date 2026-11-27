import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { GymExercise, GymSet, Workout } from "@/types/fitness";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Safely parse a numeric string from mobile inputs (accepts comma or dot).
 * Returns null if blank or invalid — strictly honoring "no field is mandatory".
 */
export function parseOptionalNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function parseOptionalInt(raw: string | number | null | undefined): number | null {
  const num = parseOptionalNumber(raw);
  if (num === null) return null;
  return Math.round(num);
}

/**
 * Format duration in seconds to a compact human-readable string:
 * e.g. 2700 -> "45m", 3925 -> "1h 05m", 185 -> "3m 05s", 45 -> "45s"
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || seconds <= 0) return "—";
  const totalSec = Math.round(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${String(mins).padStart(2, "0")}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${String(secs).padStart(2, "0")}s` : `${mins}m`;
  }
  return `${secs}s`;
}

/**
 * Format duration strictly as mm:ss or h:mm:ss for compact metric tiles
 */
export function formatDurationClock(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || seconds <= 0) return "—";
  const totalSec = Math.round(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Format swimming pace in seconds per 100m -> "2:05 /100m"
 */
export function formatSwimPace(secPer100m: number | null | undefined, withUnit = true): string {
  if (secPer100m === null || secPer100m === undefined || secPer100m <= 0) return "—";
  const total = Math.round(secPer100m);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  const base = `${mins}:${String(secs).padStart(2, "0")}`;
  return withUnit ? `${base} /100m` : base;
}

/**
 * Derive running pace (min:sec /km) from average speed in km/h
 */
export function formatRunPaceFromSpeed(speedKmh: number | null | undefined): string | null {
  if (!speedKmh || speedKmh <= 0) return null;
  const secPerKm = Math.round(3600 / speedKmh);
  const mins = Math.floor(secPerKm / 60);
  const secs = secPerKm % 60;
  return `${mins}:${String(secs).padStart(2, "0")} /km`;
}

/**
 * Format distance stored in meters:
 * - for running/walking: km (e.g. "5.42 km")
 * - for swimming: m (e.g. "1,250 m")
 */
export function formatDistance(
  meters: number | null | undefined,
  mode: "km" | "m" = "km"
): string {
  if (meters === null || meters === undefined || meters <= 0) return "—";
  if (mode === "m") {
    return `${Math.round(meters).toLocaleString("en-US")} m`;
  }
  const km = meters / 1000;
  return `${km >= 10 ? km.toFixed(1) : km.toFixed(2).replace(/\.?0+$/, "")} km`;
}

export function formatDecimal(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  return Number(val.toFixed(digits)).toString();
}

/**
 * Epley formula for Estimated 1RM: weight * (1 + reps / 30)
 */
export function estimate1RM(weightKg: number | null, reps: number | null): number | null {
  if (weightKg === null || weightKg <= 0) return null;
  if (reps === null || reps <= 0) return weightKg;
  if (reps === 1) return weightKg;
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export function calculateExerciseVolume(sets: Pick<GymSet, "reps" | "weight_kg">[]): number {
  return sets.reduce((sum, s) => {
    const w = s.weight_kg ?? 0;
    const r = s.reps ?? 0;
    return sum + w * r;
  }, 0);
}

export function calculateWorkoutVolume(exercises: Pick<GymExercise, "sets">[] | undefined): number {
  if (!exercises) return 0;
  return exercises.reduce((sum, ex) => sum + calculateExerciseVolume(ex.sets), 0);
}

export function formatGymSetCompact(set: Pick<GymSet, "reps" | "weight_kg">): string {
  const hasReps = set.reps !== null && set.reps !== undefined;
  const hasWeight = set.weight_kg !== null && set.weight_kg !== undefined;
  if (hasReps && hasWeight) {
    return `${set.reps} × ${formatDecimal(set.weight_kg, 1)} kg`;
  }
  if (hasWeight) return `${formatDecimal(set.weight_kg, 1)} kg`;
  if (hasReps) return `${set.reps} reps`;
  return "—";
}

/**
 * Convert an ISO timestamp to an HTML datetime-local value in local timezone
 */
export function toDateTimeLocalValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

/**
 * Convert an HTML datetime-local string back to an ISO string
 */
export function fromDateTimeLocalValue(localValue: string): string {
  if (!localValue) return new Date().toISOString();
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDateWithTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();

  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  });

  if (isToday) return `Today · ${time}`;
  if (isYesterday) return `Yesterday · ${time}`;
  return `${d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })} · ${time}`;
}

export function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfD = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((startOfNow.getTime() - startOfD.getTime()) / 86_400_000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Produce a concise one-line metric summary for any workout card
 */
export function getWorkoutPrimarySummary(workout: Workout): string[] {
  const pills: string[] = [];
  if (workout.sport === "gym") {
    const exCount = workout.exercises?.length ?? 0;
    const setCount =
      workout.exercises?.reduce((sum, e) => sum + e.sets.length, 0) ?? 0;
    const vol = calculateWorkoutVolume(workout.exercises);
    if (workout.duration_seconds) pills.push(formatDuration(workout.duration_seconds));
    if (exCount > 0) pills.push(`${exCount} ${exCount === 1 ? "exercise" : "exercises"}`);
    if (setCount > 0) pills.push(`${setCount} sets`);
    if (vol > 0) pills.push(`${Math.round(vol).toLocaleString("en-US")} kg vol`);
    return pills;
  }

  if (workout.sport === "running") {
    if (workout.distance_meters) pills.push(formatDistance(workout.distance_meters, "km"));
    if (workout.duration_seconds) pills.push(formatDuration(workout.duration_seconds));
    if (workout.avg_speed_kmh) pills.push(`${formatDecimal(workout.avg_speed_kmh, 1)} km/h`);
    if (workout.avg_heart_rate) pills.push(`${workout.avg_heart_rate} bpm`);
    return pills;
  }

  if (workout.sport === "swimming") {
    if (workout.distance_meters) pills.push(formatDistance(workout.distance_meters, "m"));
    if (workout.duration_seconds) pills.push(formatDuration(workout.duration_seconds));
    if (workout.avg_pace_sec_100m) pills.push(formatSwimPace(workout.avg_pace_sec_100m));
    if (workout.avg_swolf) pills.push(`SWOLF ${formatDecimal(workout.avg_swolf, 0)}`);
    if (workout.avg_heart_rate) pills.push(`${workout.avg_heart_rate} bpm`);
    return pills;
  }

  // Walking
  if (workout.distance_meters) pills.push(formatDistance(workout.distance_meters, "km"));
  if (workout.duration_seconds) pills.push(formatDuration(workout.duration_seconds));
  if (workout.calories) pills.push(`${workout.calories} kcal`);
  return pills;
}
