"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { SPORT_META, type Workout } from "@/types/fitness";
import {
  cn,
  formatDateWithTime,
  getWorkoutPrimarySummary,
} from "@/lib/utils";
import { SportIconBox } from "@/components/workouts/sport-badge";

interface WorkoutCardProps {
  workout: Workout;
  onClick?: () => void;
  showSportIcon?: boolean;
  highlight?: boolean;
}

export function WorkoutCard({
  workout,
  onClick,
  showSportIcon = true,
  highlight = false,
}: WorkoutCardProps) {
  const meta = SPORT_META[workout.sport];
  const summaryPills = getWorkoutPrimarySummary(workout);
  const title = workout.name?.trim() || `${meta.label} Session`;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "surface-card group flex w-full items-start gap-3.5 rounded-2xl p-4 text-left transition-all duration-150 hover:border-line-strong active:scale-[0.99]",
        highlight && "ring-1 ring-line-strong"
      )}
    >
      {showSportIcon && <SportIconBox sport={workout.sport} size="md" />}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-bold tracking-tight text-ink">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {formatDateWithTime(workout.performed_at)}
            </p>
          </div>
          <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </div>

        {summaryPills.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {summaryPills.map((pill, idx) => (
              <span
                key={idx}
                className="tabular-nums rounded-lg bg-surface-2 px-2 py-1 text-xs font-semibold text-ink"
              >
                {pill}
              </span>
            ))}
          </div>
        )}

        {workout.sport === "gym" &&
          workout.exercises &&
          workout.exercises.length > 0 && (
            <p className="mt-2 truncate text-xs text-ink-2">
              {workout.exercises.map((e) => e.name).join(" · ")}
            </p>
          )}

        {workout.description && (
          <p className="mt-1.5 line-clamp-1 text-xs text-muted">
            {workout.description}
          </p>
        )}
      </div>
    </button>
  );
}
