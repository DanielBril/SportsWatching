"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Check } from "lucide-react";
import { SPORT_META, type SportType, type Workout, type WorkoutInput } from "@/types/fitness";
import {
  formatDecimal,
  formatRunPaceFromSpeed,
  formatSwimPace,
  fromDateTimeLocalValue,
  parseOptionalInt,
  parseOptionalNumber,
  toDateTimeLocalValue,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface CardioLoggerFormProps {
  sport: Exclude<SportType, "gym">;
  initialWorkout?: Workout | null;
  onSave: (input: WorkoutInput) => Promise<void>;
  onCancel: () => void;
}

export function CardioLoggerForm({
  sport,
  initialWorkout,
  onSave,
  onCancel,
}: CardioLoggerFormProps) {
  const initDurSec = initialWorkout?.duration_seconds ?? null;
  const initMin =
    initDurSec !== null ? String(Math.floor(initDurSec / 60)) : "";
  const initSec =
    initDurSec !== null && initDurSec % 60 > 0
      ? String(initDurSec % 60)
      : "";

  const initPaceSec = initialWorkout?.avg_pace_sec_100m ?? null;
  const initPaceMin =
    initPaceSec !== null ? String(Math.floor(initPaceSec / 60)) : "";
  const initPaceRem =
    initPaceSec !== null ? String(initPaceSec % 60).padStart(2, "0") : "";

  const initDistance =
    initialWorkout?.distance_meters !== null &&
    initialWorkout?.distance_meters !== undefined
      ? sport === "swimming"
        ? String(Math.round(initialWorkout.distance_meters))
        : String(
            Number((initialWorkout.distance_meters / 1000).toFixed(2))
          )
      : "";

  const [performedAt, setPerformedAt] = useState(
    toDateTimeLocalValue(initialWorkout?.performed_at)
  );
  const [name, setName] = useState(initialWorkout?.name ?? "");
  const [durationMin, setDurationMin] = useState(initMin);
  const [durationSec, setDurationSec] = useState(initSec);
  const [distance, setDistance] = useState(initDistance);
  const [calories, setCalories] = useState(
    initialWorkout?.calories != null ? String(initialWorkout.calories) : ""
  );
  const [avgHr, setAvgHr] = useState(
    initialWorkout?.avg_heart_rate != null
      ? String(initialWorkout.avg_heart_rate)
      : ""
  );
  const [avgSpeed, setAvgSpeed] = useState(
    initialWorkout?.avg_speed_kmh != null
      ? String(initialWorkout.avg_speed_kmh)
      : ""
  );
  const [paceMin, setPaceMin] = useState(initPaceMin);
  const [paceSec, setPaceSec] = useState(initPaceRem);
  const [avgSwolf, setAvgSwolf] = useState(
    initialWorkout?.avg_swolf != null ? String(initialWorkout.avg_swolf) : ""
  );
  const [description, setDescription] = useState(
    initialWorkout?.description ?? ""
  );
  const [saving, setSaving] = useState(false);

  const computedDurationSec = useMemo(() => {
    const m = parseOptionalNumber(durationMin);
    const s = parseOptionalNumber(durationSec);
    if (m === null && s === null) return null;
    return Math.round((m ?? 0) * 60 + (s ?? 0));
  }, [durationMin, durationSec]);

  // Helpful optional speed / pace calculations (user never forced to use them)
  const suggestedRunSpeed = useMemo(() => {
    if (sport !== "running") return null;
    const km = parseOptionalNumber(distance);
    if (!km || !computedDurationSec || computedDurationSec <= 0) return null;
    return Number((km / (computedDurationSec / 3600)).toFixed(1));
  }, [sport, distance, computedDurationSec]);

  const effectiveRunPace = useMemo(() => {
    if (sport !== "running") return null;
    const speed = parseOptionalNumber(avgSpeed) ?? suggestedRunSpeed;
    return formatRunPaceFromSpeed(speed);
  }, [sport, avgSpeed, suggestedRunSpeed]);

  const suggestedSwimPaceSec = useMemo(() => {
    if (sport !== "swimming") return null;
    const meters = parseOptionalNumber(distance);
    if (!meters || !computedDurationSec || computedDurationSec <= 0) return null;
    return Math.round((computedDurationSec / meters) * 100);
  }, [sport, distance, computedDurationSec]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const distVal = parseOptionalNumber(distance);
      const distanceMeters =
        distVal !== null
          ? sport === "swimming"
            ? distVal
            : Number((distVal * 1000).toFixed(1))
          : null;

      let swimPaceTotal: number | null = null;
      if (sport === "swimming") {
        const pm = parseOptionalInt(paceMin);
        const ps = parseOptionalInt(paceSec);
        if (pm !== null || ps !== null) {
          swimPaceTotal = (pm ?? 0) * 60 + (ps ?? 0);
        }
      }

      const payload: WorkoutInput = {
        id: initialWorkout?.id,
        sport,
        performed_at: fromDateTimeLocalValue(performedAt),
        name: name.trim() || null,
        duration_seconds: computedDurationSec,
        description: description.trim() || null,
        distance_meters: distanceMeters,
        calories: sport === "walking" ? parseOptionalInt(calories) : null,
        avg_heart_rate:
          sport === "running" || sport === "swimming"
            ? parseOptionalInt(avgHr)
            : null,
        avg_speed_kmh:
          sport === "running" ? parseOptionalNumber(avgSpeed) : null,
        avg_pace_sec_100m: sport === "swimming" ? swimPaceTotal : null,
        avg_swolf: sport === "swimming" ? parseOptionalNumber(avgSwolf) : null,
      };

      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  const meta = SPORT_META[sport];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="space-y-4 p-4 sm:p-5">
        <p className="text-xs text-muted">
          Every field is optional — fill what you have and save in one tap.
        </p>

        {/* Primary metrics per sport */}
        {sport === "walking" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Duration
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="35"
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    min
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="00"
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    sec
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Distance
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="3.5"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  className="tabular-nums pr-10"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  km
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Est. Calories
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="220"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="tabular-nums pr-11"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  kcal
                </span>
              </div>
            </div>
          </div>
        )}

        {sport === "running" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Distance
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="5.0"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  className="tabular-nums pr-10"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  km
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Avg Heart Rate
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="152"
                  value={avgHr}
                  onChange={(e) => setAvgHr(e.target.value)}
                  className="tabular-nums pr-11"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  bpm
                </span>
              </div>
            </div>

            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Duration
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="28"
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    min
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="30"
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    sec
                  </span>
                </div>
              </div>
            </div>

            <div className="col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                  Avg Speed
                </label>
                {effectiveRunPace && (
                  <span className="tabular-nums text-xs text-muted">
                    Pace ≈ {effectiveRunPace}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder={
                      suggestedRunSpeed
                        ? formatDecimal(suggestedRunSpeed, 1)
                        : "10.5"
                    }
                    value={avgSpeed}
                    onChange={(e) => setAvgSpeed(e.target.value)}
                    className="tabular-nums pr-13"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    km/h
                  </span>
                </div>
                {suggestedRunSpeed !== null && !avgSpeed && (
                  <button
                    type="button"
                    onClick={() => setAvgSpeed(String(suggestedRunSpeed))}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Use {suggestedRunSpeed}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {sport === "swimming" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Distance
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="1500"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  className="tabular-nums pr-9"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  m
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Avg SWOLF
              </label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="39"
                value={avgSwolf}
                onChange={(e) => setAvgSwolf(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Duration
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="32"
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    min
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="00"
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    sec
                  </span>
                </div>
              </div>
            </div>

            <div className="col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                  Avg Pace (min:sec / 100m)
                </label>
                {suggestedSwimPaceSec !== null && !paceMin && !paceSec && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaceMin(String(Math.floor(suggestedSwimPaceSec / 60)));
                      setPaceSec(
                        String(suggestedSwimPaceSec % 60).padStart(2, "0")
                      );
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-500 hover:underline"
                  >
                    <Calculator className="h-3 w-3" />
                    Calc {formatSwimPace(suggestedSwimPaceSec, false)}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="2"
                    value={paceMin}
                    onChange={(e) => setPaceMin(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    min
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="05"
                    value={paceSec}
                    onChange={(e) => setPaceSec(e.target.value)}
                    className="tabular-nums pr-11"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                    sec
                  </span>
                </div>
              </div>
            </div>

            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
                Avg Heart Rate
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="138"
                  value={avgHr}
                  onChange={(e) => setAvgHr(e.target.value)}
                  className="tabular-nums pr-11"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                  bpm
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Shared optional metadata */}
        <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Session Title (Optional)
            </label>
            <Input
              type="text"
              placeholder={
                sport === "running"
                  ? "Morning 5K"
                  : sport === "swimming"
                  ? "Freestyle Laps"
                  : "Walk to Office"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Date & Time
            </label>
            <Input
              type="datetime-local"
              value={performedAt}
              onChange={(e) => setPerformedAt(e.target.value)}
              className="tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
            Short Description (Optional)
          </label>
          <Textarea
            placeholder="How did it feel? Route, pool length, energy..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="safe-bottom sticky bottom-0 flex items-center gap-2.5 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur-md sm:px-5">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          className="w-24"
        >
          Cancel
        </Button>
        <Button
          id="save-cardio-workout-btn"
          type="submit"
          size="lg"
          disabled={saving}
          className="flex-1"
        >
          <Check className="h-4 w-4" />
          {saving
            ? "Saving..."
            : initialWorkout
            ? `Update ${meta.label}`
            : `Save ${meta.label}`}
        </Button>
      </div>
    </form>
  );
}
