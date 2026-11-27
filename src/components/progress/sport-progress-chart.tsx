"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  SPORT_META,
  type SportType,
  type TimeRange,
  type Workout,
} from "@/types/fitness";
import {
  buildSportSeries,
  getDistinctGymExercises,
  SPORT_METRIC_OPTIONS,
  type SportMetricKey,
} from "@/lib/analytics";
import { cn, formatDecimal, formatSwimPace } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface SportProgressChartProps {
  workouts: Workout[];
  sport: SportType;
  compact?: boolean;
}

const RANGES: TimeRange[] = ["1M", "3M", "6M", "ALL"];

export function SportProgressChart({
  workouts,
  sport,
  compact = false,
}: SportProgressChartProps) {
  const metricOptions = SPORT_METRIC_OPTIONS[sport];
  const [selectedMetricBySport, setSelectedMetricBySport] = useState<
    Partial<Record<SportType, SportMetricKey>>
  >({});
  const [range, setRange] = useState<TimeRange>("3M");

  const gymExercises = useMemo(
    () => (sport === "gym" ? getDistinctGymExercises(workouts) : []),
    [workouts, sport]
  );

  const [selectedExercise, setSelectedExercise] = useState<string>("");

  const activeMetricKey =
    selectedMetricBySport[sport] &&
    metricOptions.some((m) => m.key === selectedMetricBySport[sport])
      ? (selectedMetricBySport[sport] as SportMetricKey)
      : metricOptions[0].key;

  const activeMetricObj =
    metricOptions.find((m) => m.key === activeMetricKey) ?? metricOptions[0];

  const effectiveExercise =
    sport === "gym"
      ? gymExercises.some((e) => e.normalizedName === selectedExercise)
        ? selectedExercise
        : gymExercises[0]?.normalizedName ?? ""
      : null;

  const points = useMemo(
    () =>
      buildSportSeries(
        workouts,
        sport,
        activeMetricObj.key,
        range,
        effectiveExercise
      ),
    [workouts, sport, activeMetricObj.key, range, effectiveExercise]
  );

  const stats = useMemo(() => {
    if (points.length === 0) return null;
    const values = points.map((p) => p.value);
    const latest = values[values.length - 1];
    const best = activeMetricObj.lowerIsBetter
      ? Math.min(...values)
      : Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    return { latest, best, avg };
  }, [points, activeMetricObj.lowerIsBetter]);

  const formatMetricValue = (v: number): string => {
    if (activeMetricObj.isPace) {
      return formatSwimPace(v, false);
    }
    if (
      activeMetricObj.unit === "m" ||
      activeMetricObj.unit === "kcal" ||
      activeMetricObj.unit === "bpm"
    ) {
      return `${Math.round(v).toLocaleString("en-US")}${
        activeMetricObj.unit ? ` ${activeMetricObj.unit}` : ""
      }`;
    }
    return `${formatDecimal(v, 1)}${
      activeMetricObj.unit ? ` ${activeMetricObj.unit}` : ""
    }`;
  };

  const meta = SPORT_META[sport];
  const gradientId = `grad-${sport}-${activeMetricObj.key}`;

  return (
    <Card className="space-y-3.5">
      {/* Header & Range pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-ink">
            {meta.label} Progress
          </h3>
          {activeMetricObj.lowerIsBetter && (
            <p className="text-[11px] text-muted">
              Lower {activeMetricObj.label.toLowerCase()} = stronger performance
            </p>
          )}
        </div>
        <div className="flex items-center rounded-xl bg-surface-2 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all",
                range === r
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              )}
            >
              {r === "ALL" ? "All" : r}
            </button>
          ))}
        </div>
      </div>

      {/* Gym exercise selector (when graphing an exercise metric) */}
      {sport === "gym" && activeMetricObj.key !== "workout_duration" && (
        <div>
          {gymExercises.length > 0 ? (
            <select
              aria-label="Select gym exercise"
              value={effectiveExercise ?? ""}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-surface-2 px-3 text-sm font-semibold text-ink focus:border-line-strong focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              {gymExercises.map((ex) => (
                <option key={ex.normalizedName} value={ex.normalizedName}>
                  {ex.displayName} ({ex.count}{" "}
                  {ex.count === 1 ? "session" : "sessions"})
                </option>
              ))}
            </select>
          ) : (
            <p className="rounded-xl border border-dashed border-line bg-surface-2/40 px-3 py-2 text-xs text-muted">
              Log gym exercises to unlock per-exercise weight & 1RM charts.
            </p>
          )}
        </div>
      )}

      {/* Metric selector pills */}
      <div className="flex flex-wrap gap-1.5">
        {metricOptions.map((opt) => {
          const active = opt.key === activeMetricObj.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() =>
                setSelectedMetricBySport((prev) => ({
                  ...prev,
                  [sport]: opt.key,
                }))
              }
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                active
                  ? `${meta.softBg} ${meta.textClass} ${meta.borderClass}`
                  : "border-transparent bg-surface-2 text-ink-2 hover:text-ink"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Summary stat row */}
      {stats && (
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-2/60 p-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Latest
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold text-ink">
              {formatMetricValue(stats.latest)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Best
            </div>
            <div
              className={cn(
                "tabular-nums mt-0.5 text-sm font-bold",
                meta.textClass
              )}
            >
              {formatMetricValue(stats.best)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Average
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold text-ink">
              {formatMetricValue(stats.avg)}
            </div>
          </div>
        </div>
      )}

      {/* Area Chart */}
      {points.length === 0 ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-2/30 px-4 text-center",
            compact ? "h-44" : "h-56"
          )}
        >
          <p className="text-sm font-semibold text-ink-2">
            No data points yet for {activeMetricObj.label}
          </p>
          <p className="mt-1 text-xs text-muted">
            Log a {meta.label.toLowerCase()} session or try widening the range
            to All.
          </p>
        </div>
      ) : (
        <div className={cn("w-full", compact ? "h-48" : "h-60")}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              margin={{ top: 8, right: 10, left: -4, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={meta.color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={meta.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-subtle)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--fg-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                domain={["auto", "auto"]}
                reversed={Boolean(activeMetricObj.isPace)}
                tick={{ fill: "var(--fg-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={46}
                tickFormatter={(v: number) =>
                  activeMetricObj.isPace ? formatSwimPace(v, false) : `${v}`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "var(--fg-primary)",
                }}
                formatter={(value: unknown) => {
                  const num = typeof value === "number" ? value : Number(value);
                  return [formatMetricValue(num), activeMetricObj.label];
                }}
                labelFormatter={(label, payload) => {
                  const sub = payload?.[0]?.payload?.subtitle;
                  return sub ? `${label} · ${sub}` : String(label);
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={meta.color}
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                dot={{ r: 3.5, fill: meta.color, strokeWidth: 0 }}
                activeDot={{ r: 5.5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
