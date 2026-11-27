"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { SPORT_META, SPORTS, type SportType, type Workout } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import {
  cn,
  formatDateWithTime,
  getWorkoutPrimarySummary,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SportIcon, SportIconBox } from "@/components/workouts/sport-badge";
import { WorkoutCard } from "@/components/workouts/workout-card";
import { WorkoutDetailSheet } from "@/components/workouts/workout-detail-sheet";
import { SportProgressChart } from "@/components/progress/sport-progress-chart";

export function WorkoutsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramSport = searchParams.get("sport") as SportType | null;
  const initialSport: SportType =
    paramSport && SPORTS.includes(paramSport) ? paramSport : "gym";

  const [activeSport, setActiveSport] = useState<SportType>(initialSport);
  const [showInlineChart, setShowInlineChart] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const {
    workouts,
    openNewWorkoutLogger,
    openEditWorkoutLogger,
    removeWorkout,
  } = useFitnessStore();

  const handleSelectSport = (sport: SportType) => {
    setActiveSport(sport);
    router.replace(`/workouts?sport=${sport}`, { scroll: false });
  };

  const sportWorkouts = useMemo(
    () => workouts.filter((w) => w.sport === activeSport),
    [workouts, activeSport]
  );

  const latest = sportWorkouts[0] ?? null;
  const pastHistory = sportWorkouts.slice(1);
  const meta = SPORT_META[activeSport];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-ink">
            Workouts
          </h1>
          <p className="text-xs text-ink-2">
            Latest results, history & sport trends
          </p>
        </div>
        <Button
          id="workouts-log-sport-btn"
          type="button"
          size="md"
          onClick={() => openNewWorkoutLogger(activeSport)}
        >
          <Plus className="h-4 w-4" />
          Log {meta.shortLabel}
        </Button>
      </div>

      {/* Sport Filter Tabs (Gym | Running | Swimming | Walking) */}
      <div
        role="tablist"
        aria-label="Sport filter"
        className="grid grid-cols-4 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        {SPORTS.map((sport) => {
          const sMeta = SPORT_META[sport];
          const active = sport === activeSport;
          return (
            <button
              key={sport}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => handleSelectSport(sport)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition-all",
                active
                  ? `${sMeta.softBg} ${sMeta.textClass} border ${sMeta.borderClass}`
                  : "border border-transparent text-ink-2 hover:bg-surface-2 hover:text-ink"
              )}
            >
              <SportIcon sport={sport} className="h-4 w-4" />
              <span>{sMeta.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Latest Workout Summary Card right at the top */}
      {latest ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Latest {meta.label}
            </span>
            <button
              type="button"
              onClick={() => setShowInlineChart((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-ink"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {showInlineChart ? "Hide Graph" : "Progress Graph"}
              {showInlineChart ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedWorkout(latest)}
            className="surface-card block w-full rounded-2xl p-4 text-left transition-all hover:border-line-strong active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <SportIconBox sport={activeSport} size="md" />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold tracking-tight text-ink">
                    {latest.name?.trim() || `${meta.label} Session`}
                  </h2>
                  <p className="text-xs text-muted">
                    {formatDateWithTime(latest.performed_at)}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-lg px-2 py-0.5 text-[11px] font-bold",
                  meta.softBg,
                  meta.textClass
                )}
              >
                Latest
              </span>
            </div>

            {getWorkoutPrimarySummary(latest).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {getWorkoutPrimarySummary(latest).map((pill, i) => (
                  <span
                    key={i}
                    className="tabular-nums rounded-xl bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-ink"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            )}

            {latest.sport === "gym" &&
              latest.exercises &&
              latest.exercises.length > 0 && (
                <p className="mt-2.5 truncate text-xs text-ink-2">
                  {latest.exercises.map((e) => e.name).join(" · ")}
                </p>
              )}

            {latest.description && (
              <p className="mt-2 line-clamp-2 text-xs text-muted">
                {latest.description}
              </p>
            )}
          </button>
        </section>
      ) : (
        <Card className="flex flex-col items-center justify-center py-10 text-center">
          <SportIconBox sport={activeSport} size="lg" className="mb-3" />
          <h2 className="text-base font-bold text-ink">
            No {meta.label.toLowerCase()} sessions yet
          </h2>
          <p className="mt-1 max-w-xs text-xs text-ink-2">
            Every field is optional — log a quick session in seconds and watch
            your momentum build.
          </p>
          <Button
            type="button"
            size="md"
            className="mt-4"
            onClick={() => openNewWorkoutLogger(activeSport)}
          >
            <Plus className="h-4 w-4" />
            Log First {meta.label}
          </Button>
        </Card>
      )}

      {/* Embedded Per-Sport Progress Graph (1 tap away) */}
      {showInlineChart && (
        <SportProgressChart
          workouts={workouts}
          sport={activeSport}
          compact
        />
      )}

      {/* Chronological History */}
      {pastHistory.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              Previous Sessions
            </h2>
            <span className="tabular-nums text-xs text-muted">
              {sportWorkouts.length} total
            </span>
          </div>
          <div className="space-y-2.5">
            {pastHistory.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                showSportIcon={false}
                onClick={() => setSelectedWorkout(workout)}
              />
            ))}
          </div>
        </section>
      )}

      <WorkoutDetailSheet
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
        onEdit={(w) => openEditWorkoutLogger(w)}
        onDelete={removeWorkout}
      />
    </div>
  );
}
