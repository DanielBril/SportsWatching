"use client";

import React, { useMemo, useState } from "react";
import { Check, Scale } from "lucide-react";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import {
  formatDecimal,
  fromDateTimeLocalValue,
  parseOptionalNumber,
  toDateTimeLocalValue,
} from "@/lib/utils";
import { DialogSheet } from "@/components/ui/dialog-sheet";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export function BodyLoggerSheet() {
  const {
    bodyMetrics,
    bodyLoggerState,
    closeBodyLogger,
    upsertBodyMetric,
  } = useFitnessStore();

  const { open, editingMetric } = bodyLoggerState;

  // Latest previous values to display as subtle muted hints
  const latestPrev = useMemo(() => {
    const others = bodyMetrics.filter((m) => m.id !== editingMetric?.id);
    const findLatest = (
      key: "weight_kg" | "muscle_mass_kg" | "fat_mass_kg" | "body_fat_pct"
    ) => {
      const hit = others.find((m) => m[key] !== null && m[key] !== undefined);
      return hit ? (hit[key] as number) : null;
    };
    return {
      weight_kg: findLatest("weight_kg"),
      muscle_mass_kg: findLatest("muscle_mass_kg"),
      fat_mass_kg: findLatest("fat_mass_kg"),
      body_fat_pct: findLatest("body_fat_pct"),
    };
  }, [bodyMetrics, editingMetric?.id]);

  return (
    <DialogSheet
      open={open}
      onClose={closeBodyLogger}
      title={editingMetric ? "Edit Body Reading" : "Log Body Reading"}
      subtitle="Smartwatch composition · all fields optional"
      headerRight={
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/12 text-sky-500">
          <Scale className="h-4 w-4" />
        </div>
      }
    >
      {open && (
        <BodyLoggerFormInner
          key={editingMetric?.id ?? "new-body"}
          initial={editingMetric}
          latestPrev={latestPrev}
          onCancel={closeBodyLogger}
          onSave={async (input) => {
            await upsertBodyMetric(input);
            closeBodyLogger();
          }}
        />
      )}
    </DialogSheet>
  );
}

interface InnerProps {
  initial: ReturnType<typeof useFitnessStore>["bodyLoggerState"]["editingMetric"];
  latestPrev: {
    weight_kg: number | null;
    muscle_mass_kg: number | null;
    fat_mass_kg: number | null;
    body_fat_pct: number | null;
  };
  onSave: (input: {
    id?: string;
    recorded_at: string;
    weight_kg?: number | null;
    muscle_mass_kg?: number | null;
    fat_mass_kg?: number | null;
    body_fat_pct?: number | null;
    notes?: string | null;
  }) => Promise<void>;
  onCancel: () => void;
}

function BodyLoggerFormInner({
  initial,
  latestPrev,
  onSave,
  onCancel,
}: InnerProps) {
  const [weight, setWeight] = useState(
    initial?.weight_kg != null ? String(initial.weight_kg) : ""
  );
  const [muscle, setMuscle] = useState(
    initial?.muscle_mass_kg != null ? String(initial.muscle_mass_kg) : ""
  );
  const [fatMass, setFatMass] = useState(
    initial?.fat_mass_kg != null ? String(initial.fat_mass_kg) : ""
  );
  const [bodyFatPct, setBodyFatPct] = useState(
    initial?.body_fat_pct != null ? String(initial.body_fat_pct) : ""
  );
  const [recordedAt, setRecordedAt] = useState(
    toDateTimeLocalValue(initial?.recorded_at)
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: initial?.id,
        recorded_at: fromDateTimeLocalValue(recordedAt),
        weight_kg: parseOptionalNumber(weight),
        muscle_mass_kg: parseOptionalNumber(muscle),
        fat_mass_kg: parseOptionalNumber(fatMass),
        body_fat_pct: parseOptionalNumber(bodyFatPct),
        notes: notes.trim() || null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3">
          {/* Weight */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Weight
            </label>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                placeholder={
                  latestPrev.weight_kg != null
                    ? formatDecimal(latestPrev.weight_kg, 1)
                    : "82.0"
                }
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="tabular-nums pr-9"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                kg
              </span>
            </div>
            {latestPrev.weight_kg !== null && (
              <p className="tabular-nums text-[11px] text-muted">
                Last: {formatDecimal(latestPrev.weight_kg, 1)} kg
              </p>
            )}
          </div>

          {/* Muscle Mass */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Muscle Mass
            </label>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                placeholder={
                  latestPrev.muscle_mass_kg != null
                    ? formatDecimal(latestPrev.muscle_mass_kg, 1)
                    : "38.0"
                }
                value={muscle}
                onChange={(e) => setMuscle(e.target.value)}
                className="tabular-nums pr-9"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                kg
              </span>
            </div>
            {latestPrev.muscle_mass_kg !== null && (
              <p className="tabular-nums text-[11px] text-muted">
                Last: {formatDecimal(latestPrev.muscle_mass_kg, 1)} kg
              </p>
            )}
          </div>

          {/* Fat Mass */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Fat Mass
            </label>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                placeholder={
                  latestPrev.fat_mass_kg != null
                    ? formatDecimal(latestPrev.fat_mass_kg, 1)
                    : "16.5"
                }
                value={fatMass}
                onChange={(e) => setFatMass(e.target.value)}
                className="tabular-nums pr-9"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                kg
              </span>
            </div>
            {latestPrev.fat_mass_kg !== null && (
              <p className="tabular-nums text-[11px] text-muted">
                Last: {formatDecimal(latestPrev.fat_mass_kg, 1)} kg
              </p>
            )}
          </div>

          {/* Body Fat % */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Body Fat %
            </label>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                placeholder={
                  latestPrev.body_fat_pct != null
                    ? formatDecimal(latestPrev.body_fat_pct, 1)
                    : "20.5"
                }
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(e.target.value)}
                className="tabular-nums pr-8"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                %
              </span>
            </div>
            {latestPrev.body_fat_pct !== null && (
              <p className="tabular-nums text-[11px] text-muted">
                Last: {formatDecimal(latestPrev.body_fat_pct, 1)}%
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-line pt-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
            Date & Time
          </label>
          <Input
            type="datetime-local"
            value={recordedAt}
            onChange={(e) => setRecordedAt(e.target.value)}
            className="tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-2">
            Note (Optional)
          </label>
          <Textarea
            placeholder="e.g. Morning fasted reading..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[68px]"
          />
        </div>
      </div>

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
          id="save-body-metric-btn"
          type="submit"
          size="lg"
          disabled={saving}
          className="flex-1"
        >
          <Check className="h-4 w-4" />
          {saving ? "Saving..." : initial ? "Update Reading" : "Save Reading"}
        </Button>
      </div>
    </form>
  );
}
