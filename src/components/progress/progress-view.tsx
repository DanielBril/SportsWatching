"use client";

import React, { useState } from "react";
import { Scale } from "lucide-react";
import { SPORT_META, SPORTS, type SportType } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { cn } from "@/lib/utils";
import { SportIcon } from "@/components/workouts/sport-badge";
import { SportProgressChart } from "@/components/progress/sport-progress-chart";
import { BodyTrendChart } from "@/components/body/body-trend-chart";
import { WeeklyActivityChart } from "@/components/dashboard/weekly-activity-chart";

type ProgressCategory = SportType | "body";

export function ProgressView() {
  const { workouts, bodyMetrics } = useFitnessStore();
  const [category, setCategory] = useState<ProgressCategory>("gym");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-ink">
          Progress & Analytics
        </h1>
        <p className="text-xs text-ink-2">
          Track improvements across sports, lifts & body composition
        </p>
      </div>

      {/* Category Switcher */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {SPORTS.map((sport) => {
          const meta = SPORT_META[sport];
          const active = category === sport;
          return (
            <button
              key={sport}
              type="button"
              onClick={() => setCategory(sport)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all",
                active
                  ? `${meta.softBg} ${meta.textClass} ${meta.borderClass}`
                  : "border-line bg-surface text-ink-2 hover:text-ink"
              )}
            >
              <SportIcon sport={sport} className="h-3.5 w-3.5" />
              {meta.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCategory("body")}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all",
            category === "body"
              ? "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400"
              : "border-line bg-surface text-ink-2 hover:text-ink"
          )}
        >
          <Scale className="h-3.5 w-3.5" />
          Body
        </button>
      </div>

      {/* Primary Interactive Chart */}
      {category === "body" ? (
        <BodyTrendChart
          metrics={bodyMetrics}
          defaultSelected={["weight_kg", "body_fat_pct"]}
          title="Body Composition Over Time"
        />
      ) : (
        <SportProgressChart workouts={workouts} sport={category} />
      )}

      {/* Weekly consistency reference */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
          Weekly Consistency
        </h2>
        <WeeklyActivityChart workouts={workouts} />
      </section>
    </div>
  );
}
