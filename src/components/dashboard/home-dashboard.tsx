"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Scale } from "lucide-react";
import { SPORT_META, SPORTS, type SportType, type Workout } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { buildBodySnapshots } from "@/lib/analytics";
import {
  formatDecimal,
  formatRelativeDate,
  getWorkoutPrimarySummary,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WeeklyActivityChart } from "@/components/dashboard/weekly-activity-chart";
import { SportIconBox } from "@/components/workouts/sport-badge";
import { WorkoutDetailSheet } from "@/components/workouts/workout-detail-sheet";

export function HomeDashboard() {
  const {
    user,
    workouts,
    bodyMetrics,
    setQuickLogOpen,
    openNewWorkoutLogger,
    openEditWorkoutLogger,
    removeWorkout,
  } = useFitnessStore();

  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const latestBySport = useMemo(() => {
    const map: Record<SportType, Workout | null> = {
      gym: null,
      running: null,
      swimming: null,
      walking: null,
    };
    for (const w of workouts) {
      if (!map[w.sport]) {
        map[w.sport] = w;
      }
    }
    return map;
  }, [workouts]);

  const bodySnapshots = useMemo(
    () => buildBodySnapshots(bodyMetrics),
    [bodyMetrics]
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
    []
  );

  return (
    <div className="space-y-5">
      {/* Top Greeting + Quick Log CTA */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {todayFormatted}
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-ink">
            {greeting}, {user?.username || "Athlete"}
          </h1>
        </div>
        <Button
          id="dashboard-log-workout-btn"
          type="button"
          size="md"
          onClick={() => setQuickLogOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Log Workout
        </Button>
      </div>

      {/* Weekly Activity Stacked Chart */}
      <WeeklyActivityChart workouts={workouts} />

      {/* Latest Results per Sport */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-tight text-ink">
            Latest Results
          </h2>
          <Link
            href="/workouts"
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-ink"
          >
            All workouts
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SPORTS.map((sport) => {
            const meta = SPORT_META[sport];
            const latest = latestBySport[sport];
            const pills = latest ? getWorkoutPrimarySummary(latest) : [];

            return (
              <Card
                key={sport}
                className="flex flex-col justify-between gap-3 p-3.5 transition-colors hover:border-line-strong"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SportIconBox sport={sport} size="sm" />
                    <div className="min-w-0">
                      <Link
                        href={`/workouts?sport=${sport}`}
                        className="block truncate text-sm font-bold text-ink hover:underline"
                      >
                        {meta.label}
                      </Link>
                      <p className="text-[11px] text-muted">
                        {latest
                          ? formatRelativeDate(latest.performed_at)
                          : "No sessions yet"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewWorkoutLogger(sport)}
                    aria-label={`Log ${meta.label}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {latest ? (
                  <button
                    type="button"
                    onClick={() => setSelectedWorkout(latest)}
                    className="space-y-1.5 text-left"
                  >
                    {latest.name && (
                      <p className="truncate text-xs font-semibold text-ink-2">
                        {latest.name}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {pills.length > 0 ? (
                        pills.slice(0, 3).map((pill, i) => (
                          <span
                            key={i}
                            className="tabular-nums rounded-md bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink"
                          >
                            {pill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted">
                          Logged session
                        </span>
                      )}
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openNewWorkoutLogger(sport)}
                    className="rounded-xl border border-dashed border-line py-2 text-center text-xs font-semibold text-muted transition-colors hover:border-line-strong hover:text-ink"
                  >
                    + Log first {meta.label.toLowerCase()}
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Compact Body Composition Strip */}
      <Link href="/body" className="block">
        <Card className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-line-strong">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/12 text-sky-500">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">Body Check-in</h2>
              <p className="tabular-nums text-xs text-ink-2">
                {bodySnapshots.weight_kg.latestValue !== null ? (
                  <>
                    <strong className="text-ink">
                      {formatDecimal(bodySnapshots.weight_kg.latestValue, 1)} kg
                    </strong>
                    {bodySnapshots.body_fat_pct.latestValue !== null && (
                      <>
                        {" "}
                        ·{" "}
                        {formatDecimal(
                          bodySnapshots.body_fat_pct.latestValue,
                          1
                        )}
                        % fat
                      </>
                    )}
                    {bodySnapshots.muscle_mass_kg.latestValue !== null && (
                      <>
                        {" "}
                        ·{" "}
                        {formatDecimal(
                          bodySnapshots.muscle_mass_kg.latestValue,
                          1
                        )}{" "}
                        kg muscle
                      </>
                    )}
                  </>
                ) : (
                  "Tap to log smartwatch weight & body fat"
                )}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
        </Card>
      </Link>

      {/* Detail Sheet when tapping a Latest Result */}
      <WorkoutDetailSheet
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
        onEdit={(w) => openEditWorkoutLogger(w)}
        onDelete={removeWorkout}
      />
    </div>
  );
}
