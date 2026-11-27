"use client";

import React from "react";
import { ChevronRight, Scale } from "lucide-react";
import { SPORT_META, SPORTS, type SportType } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { DialogSheet } from "@/components/ui/dialog-sheet";
import { SportIconBox } from "@/components/workouts/sport-badge";

const SPORT_SUBTITLES: Record<SportType, string> = {
  gym: "Exercises, sets, supersets & previous hints",
  running: "Distance, duration, speed & heart rate",
  swimming: "Meters, pace /100m, SWOLF & heart rate",
  walking: "Duration, distance & est. calories",
};

export function QuickLogSheet() {
  const {
    quickLogOpen,
    setQuickLogOpen,
    openNewWorkoutLogger,
    openNewBodyLogger,
  } = useFitnessStore();

  return (
    <DialogSheet
      open={quickLogOpen}
      onClose={() => setQuickLogOpen(false)}
      title="Quick Log"
      subtitle="Pick an activity — every field is optional"
    >
      <div className="safe-bottom space-y-2.5 p-4 sm:p-5">
        {SPORTS.map((sport) => {
          const meta = SPORT_META[sport];
          return (
            <button
              key={sport}
              id={`quick-log-${sport}`}
              type="button"
              onClick={() => openNewWorkoutLogger(sport)}
              className="surface-card group flex w-full items-center gap-3.5 rounded-2xl p-3.5 text-left transition-all hover:border-line-strong active:scale-[0.99]"
            >
              <SportIconBox sport={sport} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-ink">{meta.label}</div>
                <div className="truncate text-xs text-muted">
                  {SPORT_SUBTITLES[sport]}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
            </button>
          );
        })}

        <div className="pt-1">
          <button
            id="quick-log-body"
            type="button"
            onClick={openNewBodyLogger}
            className="surface-card group flex w-full items-center gap-3.5 rounded-2xl p-3.5 text-left transition-all hover:border-line-strong active:scale-[0.99]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/12 text-sky-500">
              <Scale className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-ink">
                Body Composition Reading
              </div>
              <div className="truncate text-xs text-muted">
                Smartwatch weight, muscle, fat mass & fat %
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
          </button>
        </div>
      </div>
    </DialogSheet>
  );
}
