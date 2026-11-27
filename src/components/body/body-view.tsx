"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Plus, Scale, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { BODY_METRIC_CONFIGS, type BodyMetric } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { buildBodySnapshots } from "@/lib/analytics";
import { cn, formatDateWithTime, formatDecimal } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BodyTrendChart } from "@/components/body/body-trend-chart";

function formatSignedDelta(delta: number | null, unit: string): string | null {
  if (delta === null) return null;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${formatDecimal(delta, 1)}${unit === "%" ? "%" : ` ${unit}`}`;
}

function getDeltaColorClass(
  delta: number | null,
  higherIsBetter: boolean | null
): string {
  if (delta === null || delta === 0 || higherIsBetter === null) {
    return "text-muted";
  }
  const good = higherIsBetter ? delta > 0 : delta < 0;
  return good
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-amber-600 dark:text-amber-400";
}

export function BodyView() {
  const {
    bodyMetrics,
    openNewBodyLogger,
    openEditBodyLogger,
    removeBodyMetric,
  } = useFitnessStore();

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const snapshots = useMemo(
    () => buildBodySnapshots(bodyMetrics),
    [bodyMetrics]
  );

  const handleConfirmDelete = async (id: string) => {
    await removeBodyMetric(id);
    setDeletingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & CTA */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-ink">
            Body Composition
          </h1>
          <p className="text-xs text-ink-2">
            Smartwatch readings & progress over time
          </p>
        </div>
        <Button
          id="log-body-reading-btn"
          type="button"
          size="md"
          onClick={openNewBodyLogger}
        >
          <Plus className="h-4 w-4" />
          Log Reading
        </Button>
      </div>

      {/* 2x2 Latest Snapshot Cards */}
      <div className="grid grid-cols-2 gap-3">
        {BODY_METRIC_CONFIGS.map((cfg) => {
          const stat = snapshots[cfg.key];
          const prevStr = formatSignedDelta(stat.deltaFromPrev, cfg.unit);
          const d30Str = formatSignedDelta(stat.deltaFrom30d, cfg.unit);

          return (
            <Card key={cfg.key} className="flex flex-col justify-between p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-2">
                  {cfg.label}
                </span>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cfg.color }}
                />
              </div>

              <div className="mt-2.5 flex items-baseline gap-1">
                <span className="tabular-nums text-2xl font-extrabold tracking-tight text-ink">
                  {stat.latestValue !== null
                    ? formatDecimal(stat.latestValue, 1)
                    : "—"}
                </span>
                {stat.latestValue !== null && (
                  <span className="text-xs font-medium text-muted">
                    {cfg.unit}
                  </span>
                )}
              </div>

              <div className="mt-2.5 space-y-0.5 text-[11px]">
                {prevStr ? (
                  <div
                    className={cn(
                      "tabular-nums flex items-center gap-1 font-semibold",
                      getDeltaColorClass(stat.deltaFromPrev, cfg.higherIsBetter)
                    )}
                  >
                    {stat.deltaFromPrev !== null && stat.deltaFromPrev > 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : stat.deltaFromPrev !== null &&
                      stat.deltaFromPrev < 0 ? (
                      <TrendingDown className="h-3 w-3" />
                    ) : null}
                    <span>{prevStr} vs prev</span>
                  </div>
                ) : (
                  <div className="text-muted">No previous reading</div>
                )}

                {d30Str && (
                  <div className="tabular-nums text-muted">
                    {d30Str} / 30d
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Over-time Trend Chart */}
      <BodyTrendChart metrics={bodyMetrics} />

      {/* History List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-tight text-ink">
            Reading History
          </h2>
          <span className="tabular-nums text-xs text-muted">
            {bodyMetrics.length} {bodyMetrics.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {bodyMetrics.length === 0 ? (
          <Card className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-500">
              <Scale className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-ink">No body readings yet</p>
            <p className="mt-1 max-w-xs text-xs text-ink-2">
              Log weight, muscle mass, fat mass, or body fat % whenever you step
              on your smartwatch scale.
            </p>
            <Button
              type="button"
              size="md"
              className="mt-4"
              onClick={openNewBodyLogger}
            >
              <Plus className="h-4 w-4" />
              Log First Reading
            </Button>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {bodyMetrics.map((entry: BodyMetric) => {
              const isConfirming = deletingId === entry.id;
              return (
                <Card key={entry.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-ink-2">
                        {formatDateWithTime(entry.recorded_at)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {entry.weight_kg !== null && (
                          <span className="tabular-nums rounded-lg bg-surface-2 px-2 py-1 text-xs font-semibold text-ink">
                            {formatDecimal(entry.weight_kg, 1)} kg
                          </span>
                        )}
                        {entry.muscle_mass_kg !== null && (
                          <span className="tabular-nums rounded-lg bg-emerald-500/12 px-2 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            Muscle {formatDecimal(entry.muscle_mass_kg, 1)} kg
                          </span>
                        )}
                        {entry.fat_mass_kg !== null && (
                          <span className="tabular-nums rounded-lg bg-amber-500/12 px-2 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            Fat {formatDecimal(entry.fat_mass_kg, 1)} kg
                          </span>
                        )}
                        {entry.body_fat_pct !== null && (
                          <span className="tabular-nums rounded-lg bg-rose-500/12 px-2 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            {formatDecimal(entry.body_fat_pct, 1)}% BF
                          </span>
                        )}
                      </div>
                      {entry.notes && (
                        <p className="mt-2 text-xs text-muted">{entry.notes}</p>
                      )}
                    </div>

                    {!isConfirming ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditBodyLogger(entry)}
                          aria-label="Edit reading"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(entry.id)}
                          aria-label="Delete reading"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-rose-500/12 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => handleConfirmDelete(entry.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
