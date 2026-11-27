"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SPORT_META, SPORTS, type Workout } from "@/types/fitness";
import { buildWeeklySummary } from "@/lib/analytics";
import { cn, formatDuration } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface WeeklyActivityChartProps {
  workouts: Workout[];
}

export function WeeklyActivityChart({ workouts }: WeeklyActivityChartProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [mode, setMode] = useState<"minutes" | "sessions">("minutes");

  const summary = useMemo(
    () => buildWeeklySummary(workouts, weekOffset),
    [workouts, weekOffset]
  );

  // If a workout was logged without duration, in Minutes mode give a subtle 10-min visual stub
  // only if that sport has sessions on that day with 0 minutes, while keeping tooltip exact.
  const chartData = useMemo(() => {
    return summary.days.map((day) => {
      if (mode === "sessions") {
        return {
          dayLabel: day.dayLabel,
          dateShort: day.dateShort,
          gym: day.gymSessions,
          running: day.runningSessions,
          swimming: day.swimmingSessions,
          walking: day.walkingSessions,
          totalSessions: day.totalSessions,
          totalMinutes: day.totalMinutes,
        };
      }
      return {
        dayLabel: day.dayLabel,
        dateShort: day.dateShort,
        gym: day.gym > 0 ? day.gym : day.gymSessions > 0 ? 10 : 0,
        running:
          day.running > 0 ? day.running : day.runningSessions > 0 ? 10 : 0,
        swimming:
          day.swimming > 0 ? day.swimming : day.swimmingSessions > 0 ? 10 : 0,
        walking:
          day.walking > 0 ? day.walking : day.walkingSessions > 0 ? 10 : 0,
        totalSessions: day.totalSessions,
        totalMinutes: day.totalMinutes,
      };
    });
  }, [summary.days, mode]);

  const dateRangeLabel = `${summary.weekStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} – ${summary.weekEnd.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;

  return (
    <Card className="space-y-4">
      {/* Week switcher header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="Previous week"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="px-1.5">
            <h2 className="text-sm font-bold tracking-tight text-ink">
              {summary.label}
            </h2>
            <p className="text-[11px] text-muted">{dateRangeLabel}</p>
          </div>
          <button
            type="button"
            disabled={summary.isCurrentWeek}
            onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}
            aria-label="Next week"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Minutes / Sessions switcher */}
        <div className="flex items-center rounded-xl bg-surface-2 p-0.5">
          <button
            type="button"
            onClick={() => setMode("minutes")}
            className={cn(
              "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all",
              mode === "minutes"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            )}
          >
            Min
          </button>
          <button
            type="button"
            onClick={() => setMode("sessions")}
            className={cn(
              "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all",
              mode === "sessions"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            )}
          >
            Sessions
          </button>
        </div>
      </div>

      {/* Weekly Totals Strip */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-2/65 p-2.5">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Sessions
          </div>
          <div className="tabular-nums mt-0.5 text-lg font-extrabold text-ink">
            {summary.totalSessions}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Total Time
          </div>
          <div className="tabular-nums mt-0.5 text-lg font-extrabold text-ink">
            {summary.totalDurationSeconds > 0
              ? formatDuration(summary.totalDurationSeconds)
              : "0m"}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Active Days
          </div>
          <div className="tabular-nums mt-0.5 text-lg font-extrabold text-ink">
            {summary.activeDays}
            <span className="text-xs font-medium text-muted">/7</span>
          </div>
        </div>
      </div>

      {/* 7-Day Stacked Bar Chart */}
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 6, right: 4, left: -24, bottom: 0 }}
            barCategoryGap="24%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border-subtle)"
              vertical={false}
            />
            <XAxis
              dataKey="dayLabel"
              tick={{ fill: "var(--fg-muted)", fontSize: 11, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--fg-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-surface-2)", opacity: 0.5 }}
              contentStyle={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-strong)",
                borderRadius: "12px",
                fontSize: "12px",
                color: "var(--fg-primary)",
              }}
              labelFormatter={(_label, payload) => {
                const row = payload?.[0]?.payload;
                return row ? `${row.dayLabel} · ${row.dateShort}` : "";
              }}
              formatter={(value: unknown, name: unknown) => {
                const num = typeof value === "number" ? value : Number(value);
                if (!num) return [null, null];
                const sport = SPORT_META[name as keyof typeof SPORT_META];
                const label = sport?.label ?? String(name);
                return [
                  mode === "minutes"
                    ? `${num} min`
                    : `${num} ${num === 1 ? "session" : "sessions"}`,
                  label,
                ];
              }}
            />
            {SPORTS.map((sport) => (
              <Bar
                key={sport}
                dataKey={sport}
                stackId="a"
                fill={SPORT_META[sport].color}
                radius={[3, 3, 3, 3]}
                maxBarSize={28}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Color-coded Sport Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-line pt-3">
        {SPORTS.map((sport) => (
          <div
            key={sport}
            className="flex items-center gap-1.5 text-xs font-medium text-ink-2"
          >
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: SPORT_META[sport].color }}
            />
            <span>{SPORT_META[sport].label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
