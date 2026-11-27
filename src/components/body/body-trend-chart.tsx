"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BODY_METRIC_CONFIGS,
  type BodyMetric,
  type BodyMetricKey,
  type TimeRange,
} from "@/types/fitness";
import { getCutoffDateForRange } from "@/lib/analytics";
import { cn, formatDecimal, formatShortDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface BodyTrendChartProps {
  metrics: BodyMetric[];
  defaultSelected?: BodyMetricKey[];
  title?: string;
}

const RANGES: TimeRange[] = ["1M", "3M", "6M", "ALL"];

export function BodyTrendChart({
  metrics,
  defaultSelected = ["weight_kg"],
  title = "Body Composition Trend",
}: BodyTrendChartProps) {
  const [selectedKeys, setSelectedKeys] =
    useState<BodyMetricKey[]>(defaultSelected);
  const [range, setRange] = useState<TimeRange>("3M");

  const toggleMetric = (key: BodyMetricKey) => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) {
        // Keep at least one selected
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const chartData = useMemo(() => {
    const cutoff = getCutoffDateForRange(range);
    return [...metrics]
      .filter((m) => (!cutoff ? true : new Date(m.recorded_at) >= cutoff))
      .sort(
        (a, b) =>
          new Date(a.recorded_at).getTime() -
          new Date(b.recorded_at).getTime()
      )
      .filter((m) =>
        selectedKeys.some((k) => m[k] !== null && m[k] !== undefined)
      )
      .map((m) => ({
        date: m.recorded_at,
        label: formatShortDate(m.recorded_at),
        weight_kg: m.weight_kg,
        muscle_mass_kg: m.muscle_mass_kg,
        fat_mass_kg: m.fat_mass_kg,
        body_fat_pct: m.body_fat_pct,
      }));
  }, [metrics, range, selectedKeys]);

  const hasKgSelected = selectedKeys.some((k) => k !== "body_fat_pct");
  const hasPctSelected = selectedKeys.includes("body_fat_pct");

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold tracking-tight text-ink">{title}</h3>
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

      {/* Selectable metric pills (multi-select supported) */}
      <div className="flex flex-wrap gap-1.5">
        {BODY_METRIC_CONFIGS.map((cfg) => {
          const active = selectedKeys.includes(cfg.key);
          return (
            <button
              key={cfg.key}
              type="button"
              onClick={() => toggleMetric(cfg.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                active
                  ? "border-line-strong bg-surface-2 text-ink shadow-xs"
                  : "border-transparent bg-surface-2/50 text-muted hover:text-ink-2"
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: cfg.color,
                  opacity: active ? 1 : 0.35,
                }}
              />
              {cfg.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Chart */}
      {chartData.length < 2 ? (
        <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-2/30 px-4 text-center">
          <p className="text-sm font-semibold text-ink-2">
            {chartData.length === 1
              ? "Log one more reading to plot your trend"
              : "No body readings in this time range"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Select another range or log a reading from your smartwatch.
          </p>
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: hasPctSelected && hasKgSelected ? 4 : 10, left: -4, bottom: 0 }}
            >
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
                minTickGap={22}
              />
              {hasKgSelected && (
                <YAxis
                  yAxisId="kg"
                  domain={["auto", "auto"]}
                  tick={{ fill: "var(--fg-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(v: number) => `${Number(v.toFixed(1))}`}
                />
              )}
              {hasPctSelected && (
                <YAxis
                  yAxisId="pct"
                  orientation={hasKgSelected ? "right" : "left"}
                  domain={["auto", "auto"]}
                  tick={{ fill: "var(--fg-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={(v: number) => `${v}%`}
                />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "var(--fg-primary)",
                }}
                formatter={(value: unknown, name: unknown) => {
                  const cfg = BODY_METRIC_CONFIGS.find((c) => c.key === name);
                  const num = typeof value === "number" ? value : Number(value);
                  return [
                    `${formatDecimal(num, 1)} ${cfg?.unit ?? ""}`,
                    cfg?.label ?? String(name),
                  ];
                }}
              />
              {BODY_METRIC_CONFIGS.filter((c) =>
                selectedKeys.includes(c.key)
              ).map((cfg) => (
                <Line
                  key={cfg.key}
                  type="monotone"
                  dataKey={cfg.key}
                  yAxisId={cfg.key === "body_fat_pct" ? "pct" : "kg"}
                  stroke={cfg.color}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: cfg.color, strokeWidth: 0 }}
                  activeDot={{ r: 5.5 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
