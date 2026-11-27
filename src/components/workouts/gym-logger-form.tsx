"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Link2,
  Play,
  Plus,
  Repeat,
  Square,
  Trash2,
  Unlink,
} from "lucide-react";
import type {
  GymExerciseDraft,
  GymSetDraft,
  Workout,
  WorkoutInput,
} from "@/types/fitness";
import {
  cn,
  formatDecimal,
  formatDurationClock,
  formatGymSetCompact,
  formatRelativeDate,
  fromDateTimeLocalValue,
  generateId,
  parseOptionalInt,
  parseOptionalNumber,
  toDateTimeLocalValue,
} from "@/lib/utils";
import {
  buildExerciseHistoryIndex,
  findPreviousExerciseRecord,
  getExerciseSuggestions,
  type PreviousExerciseRecord,
} from "@/lib/exercise-matcher";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface GymLoggerFormProps {
  allWorkouts: Workout[];
  initialWorkout?: Workout | null;
  onSave: (input: WorkoutInput) => Promise<void>;
  onCancel: () => void;
}

interface EditableSet {
  id: string;
  weight: string;
  reps: string;
  completed: boolean;
}

interface EditableExercise {
  id: string;
  name: string;
  supersetGroupId: string | null;
  notes: string;
  sets: EditableSet[];
}

function createEmptySet(weight = "", reps = ""): EditableSet {
  return {
    id: generateId(),
    weight,
    reps,
    completed: true,
  };
}

function createEmptyExercise(
  supersetGroupId: string | null = null,
  initialSetCount = 3
): EditableExercise {
  return {
    id: generateId(),
    name: "",
    supersetGroupId,
    notes: "",
    sets: Array.from({ length: initialSetCount }, () => createEmptySet()),
  };
}

interface RenderBlock {
  supersetGroupId: string | null;
  letter: string | null;
  items: { exercise: EditableExercise; index: number }[];
}

function groupEditableExercises(exercises: EditableExercise[]): RenderBlock[] {
  const blocks: RenderBlock[] = [];
  const letterMap = new Map<string, string>();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  // Count how many exercises belong to each superset group
  const counts = new Map<string, number>();
  for (const ex of exercises) {
    if (ex.supersetGroupId) {
      counts.set(ex.supersetGroupId, (counts.get(ex.supersetGroupId) ?? 0) + 1);
    }
  }

  exercises.forEach((exercise, index) => {
    const gid =
      exercise.supersetGroupId && (counts.get(exercise.supersetGroupId) ?? 0) > 1
        ? exercise.supersetGroupId
        : null;

    if (!gid) {
      blocks.push({
        supersetGroupId: null,
        letter: null,
        items: [{ exercise, index }],
      });
      return;
    }

    let letter = letterMap.get(gid);
    if (!letter) {
      letter = letters[letterMap.size % letters.length];
      letterMap.set(gid, letter);
    }

    const last = blocks[blocks.length - 1];
    if (last && last.supersetGroupId === gid) {
      last.items.push({ exercise, index });
    } else {
      blocks.push({
        supersetGroupId: gid,
        letter,
        items: [{ exercise, index }],
      });
    }
  });

  return blocks;
}

export function GymLoggerForm({
  allWorkouts,
  initialWorkout,
  onSave,
  onCancel,
}: GymLoggerFormProps) {
  const [name, setName] = useState(initialWorkout?.name ?? "");
  const [durationMin, setDurationMin] = useState(
    initialWorkout?.duration_seconds
      ? String(Math.round(initialWorkout.duration_seconds / 60))
      : ""
  );
  const [performedAt, setPerformedAt] = useState(
    toDateTimeLocalValue(initialWorkout?.performed_at)
  );
  const [description, setDescription] = useState(
    initialWorkout?.description ?? ""
  );
  const [showMetaDetails, setShowMetaDetails] = useState(
    Boolean(initialWorkout?.description)
  );

  // Optional live stopwatch for during-workout logging
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Per-superset view mode ("stacked" vs "alternating" rounds)
  const [alternatingGroups, setAlternatingGroups] = useState<
    Record<string, boolean>
  >({});

  // Track which exercise name input currently has open autocomplete dropdown
  const [focusedExId, setFocusedExId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [exercises, setExercises] = useState<EditableExercise[]>(() => {
    if (initialWorkout?.exercises && initialWorkout.exercises.length > 0) {
      return initialWorkout.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        supersetGroupId: ex.superset_group_id,
        notes: ex.notes ?? "",
        sets:
          ex.sets.length > 0
            ? ex.sets.map((s) => ({
                id: s.id,
                weight: s.weight_kg !== null ? String(s.weight_kg) : "",
                reps: s.reps !== null ? String(s.reps) : "",
                completed: s.completed,
              }))
            : [createEmptySet()],
      }));
    }
    return [createEmptyExercise(null, 3)];
  });

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Build fuzzy-searchable history from previous gym workouts (excluding current edit target)
  const historyIndex = useMemo(
    () => buildExerciseHistoryIndex(allWorkouts, initialWorkout?.id),
    [allWorkouts, initialWorkout?.id]
  );

  // Recent distinct gym workout titles for 1-tap naming
  const recentWorkoutNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const w of allWorkouts) {
      if (w.sport !== "gym" || !w.name?.trim()) continue;
      const trimmed = w.name.trim();
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        names.push(trimmed);
        if (names.length >= 4) break;
      }
    }
    return names;
  }, [allWorkouts]);

  // Resolve previous record hints for each exercise in the form
  const previousMatchByExId = useMemo(() => {
    const map = new Map<string, PreviousExerciseRecord | null>();
    for (const ex of exercises) {
      map.set(ex.id, findPreviousExerciseRecord(ex.name, historyIndex));
    }
    return map;
  }, [exercises, historyIndex]);

  const updateExercise = (
    exId: string,
    updater: (ex: EditableExercise) => EditableExercise
  ) => {
    setExercises((prev) => prev.map((ex) => (ex.id === exId ? updater(ex) : ex)));
  };

  const updateSet = (
    exId: string,
    setId: string,
    patch: Partial<EditableSet>
  ) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
    }));
  };

  const addSet = (exId: string, copyLast = false) => {
    updateExercise(exId, (ex) => {
      const last = ex.sets[ex.sets.length - 1];
      const nextSet =
        copyLast && last
          ? createEmptySet(last.weight, last.reps)
          : createEmptySet();
      return { ...ex, sets: [...ex.sets, nextSet] };
    });
  };

  const removeSet = (exId: string, setId: string) => {
    updateExercise(exId, (ex) => {
      if (ex.sets.length <= 1) {
        return { ...ex, sets: [createEmptySet()] };
      }
      return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
    });
  };

  const addStandaloneExercise = () => {
    setExercises((prev) => [...prev, createEmptyExercise(null, 3)]);
  };

  const removeExercise = (exId: string) => {
    setExercises((prev) => {
      const next = prev.filter((ex) => ex.id !== exId);
      // Clean up orphaned 1-item superset group IDs
      const counts = new Map<string, number>();
      next.forEach((ex) => {
        if (ex.supersetGroupId) {
          counts.set(
            ex.supersetGroupId,
            (counts.get(ex.supersetGroupId) ?? 0) + 1
          );
        }
      });
      return next.map((ex) =>
        ex.supersetGroupId && (counts.get(ex.supersetGroupId) ?? 0) < 2
          ? { ...ex, supersetGroupId: null }
          : ex
      );
    });
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= exercises.length) return;
    setExercises((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  // Add a brand-new exercise directly linked in a superset with `exIndex`
  const addSupersetExercise = (exIndex: number) => {
    setExercises((prev) => {
      const current = prev[exIndex];
      if (!current) return prev;
      const groupId = current.supersetGroupId ?? generateId();
      const updated = prev.map((ex, idx) =>
        idx === exIndex ? { ...ex, supersetGroupId: groupId } : ex
      );
      const paired = createEmptyExercise(groupId, current.sets.length || 3);
      // Insert right after the last item in this superset group
      let insertAt = exIndex + 1;
      while (
        insertAt < updated.length &&
        updated[insertAt].supersetGroupId === groupId
      ) {
        insertAt += 1;
      }
      updated.splice(insertAt, 0, paired);
      return updated;
    });
  };

  // Link exercise at exIndex with the immediately following exercise
  const linkWithNextExercise = (exIndex: number) => {
    setExercises((prev) => {
      const current = prev[exIndex];
      const next = prev[exIndex + 1];
      if (!current || !next) return prev;
      const groupId =
        current.supersetGroupId ?? next.supersetGroupId ?? generateId();
      return prev.map((ex, idx) =>
        idx === exIndex || idx === exIndex + 1
          ? { ...ex, supersetGroupId: groupId }
          : ex
      );
    });
  };

  // Unlink an exercise from its superset
  const unlinkSuperset = (exId: string) => {
    setExercises((prev) => {
      const next = prev.map((ex) =>
        ex.id === exId ? { ...ex, supersetGroupId: null } : ex
      );
      const counts = new Map<string, number>();
      next.forEach((ex) => {
        if (ex.supersetGroupId) {
          counts.set(
            ex.supersetGroupId,
            (counts.get(ex.supersetGroupId) ?? 0) + 1
          );
        }
      });
      return next.map((ex) =>
        ex.supersetGroupId && (counts.get(ex.supersetGroupId) ?? 0) < 2
          ? { ...ex, supersetGroupId: null }
          : ex
      );
    });
  };

  // Add one round (1 set to every exercise in a superset group)
  const addSupersetRound = (groupId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.supersetGroupId !== groupId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            createEmptySet(last?.weight ?? "", last?.reps ?? ""),
          ],
        };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedMin = parseOptionalNumber(durationMin);
      const finalDurationSec =
        parsedMin !== null
          ? Math.round(parsedMin * 60)
          : elapsedSec > 0
          ? elapsedSec
          : null;

      // Normalize orphan superset IDs before saving
      const groupCounts = new Map<string, number>();
      exercises.forEach((ex) => {
        if (ex.supersetGroupId) {
          groupCounts.set(
            ex.supersetGroupId,
            (groupCounts.get(ex.supersetGroupId) ?? 0) + 1
          );
        }
      });

      const exerciseDrafts: GymExerciseDraft[] = exercises.map((ex, idx) => {
        const sets: GymSetDraft[] = ex.sets.map((s, sIdx) => ({
          id: s.id,
          set_number: sIdx + 1,
          reps: parseOptionalInt(s.reps),
          weight_kg: parseOptionalNumber(s.weight),
          completed: s.completed,
        }));
        const validSuperset =
          ex.supersetGroupId && (groupCounts.get(ex.supersetGroupId) ?? 0) > 1
            ? ex.supersetGroupId
            : null;
        return {
          id: ex.id,
          name: ex.name,
          order_index: idx,
          superset_group_id: validSuperset,
          notes: ex.notes.trim() || null,
          sets,
        };
      });

      await onSave({
        id: initialWorkout?.id,
        sport: "gym",
        performed_at: fromDateTimeLocalValue(performedAt),
        name: name.trim() || null,
        duration_seconds: finalDurationSec,
        description: description.trim() || null,
        exercises: exerciseDrafts,
      });
    } finally {
      setSaving(false);
    }
  };

  const blocks = useMemo(() => groupEditableExercises(exercises), [exercises]);

  const renderExerciseHeader = (
    ex: EditableExercise,
    exIndex: number,
    supersetBadge?: string
  ) => {
    const prevRecord = previousMatchByExId.get(ex.id);
    const suggestions =
      focusedExId === ex.id ? getExerciseSuggestions(ex.name, historyIndex, 5) : [];
    const nextEx = exercises[exIndex + 1];
    const canLinkNext =
      !ex.supersetGroupId && Boolean(nextEx) && !nextEx.supersetGroupId;

    return (
      <div className="space-y-2">
        <div className="flex items-start gap-2">
          {supersetBadge && (
            <span className="mt-2 inline-flex h-6 shrink-0 items-center rounded-md bg-amber-500/18 px-1.5 font-mono text-xs font-bold text-amber-500">
              {supersetBadge}
            </span>
          )}

          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="Exercise name (e.g. Bench Press)"
              value={ex.name}
              onFocus={() => setFocusedExId(ex.id)}
              onBlur={() => {
                // Allow click on suggestion item before closing
                setTimeout(() => {
                  setFocusedExId((cur) => (cur === ex.id ? null : cur));
                }, 150);
              }}
              onChange={(e) =>
                updateExercise(ex.id, (cur) => ({
                  ...cur,
                  name: e.target.value,
                }))
              }
              className="h-10 bg-surface font-semibold"
            />

            {/* Autocomplete suggestions dropdown */}
            {focusedExId === ex.id && suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-11 z-30 max-h-52 overflow-y-auto rounded-xl border border-line-strong bg-surface shadow-xl">
                {suggestions.map((item) => {
                  const firstSet = item.sets[0];
                  return (
                    <button
                      key={item.normalizedName}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        updateExercise(ex.id, (cur) => ({
                          ...cur,
                          name: item.name,
                        }));
                        setFocusedExId(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 border-b border-line/60 px-3 py-2.5 text-left text-sm transition-colors last:border-b-0 hover:bg-surface-2"
                    >
                      <span className="truncate font-medium text-ink">
                        {item.name}
                      </span>
                      <span className="tabular-nums shrink-0 text-xs text-muted">
                        {firstSet ? formatGymSetCompact(firstSet) : ""} ·{" "}
                        {formatRelativeDate(item.performedAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Exercise controls */}
          <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
            <button
              type="button"
              disabled={exIndex === 0}
              onClick={() => moveExercise(exIndex, -1)}
              aria-label="Move exercise up"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-25"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={exIndex === exercises.length - 1}
              onClick={() => moveExercise(exIndex, 1)}
              aria-label="Move exercise down"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-25"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => removeExercise(ex.id)}
              aria-label="Remove exercise"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-rose-500/15 hover:text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Previous record inline match indicator (muted gray) + Superset controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {prevRecord ? (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                <span className="truncate">
                  Last:{" "}
                  <span className="font-medium text-ink-2">
                    {prevRecord.name}
                  </span>{" "}
                  · {formatRelativeDate(prevRecord.performedAt)}
                </span>
                {prevRecord.matchType !== "exact" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateExercise(ex.id, (cur) => ({
                        ...cur,
                        name: prevRecord.name,
                      }))
                    }
                    className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-ink-2 hover:text-ink"
                  >
                    Use name
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[11px] text-muted">
                {ex.name.trim().length >= 2
                  ? "First time logging this exercise"
                  : "Type to see previous sets inline"}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {ex.supersetGroupId ? (
              <button
                type="button"
                onClick={() => unlinkSuperset(ex.id)}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-surface-2 px-2 text-[11px] font-semibold text-ink-2 hover:text-ink"
              >
                <Unlink className="h-3 w-3" />
                Unlink
              </button>
            ) : (
              <>
                {canLinkNext && (
                  <button
                    type="button"
                    onClick={() => linkWithNextExercise(exIndex)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 text-[11px] font-semibold text-amber-600 dark:text-amber-400"
                  >
                    <Link2 className="h-3 w-3" />
                    Link Next
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => addSupersetExercise(exIndex)}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-surface-2 px-2 text-[11px] font-semibold text-ink-2 hover:text-amber-500"
                >
                  <Link2 className="h-3 w-3" />
                  + Superset
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSetRow = (
    ex: EditableExercise,
    set: EditableSet,
    setIdx: number,
    prevRecord: PreviousExerciseRecord | null | undefined,
    prefixBadge?: string
  ) => {
    const prevSet = prevRecord?.sets[setIdx] ?? null;
    const prevLabel = prevSet ? formatGymSetCompact(prevSet) : "—";

    const fillFromPrev = () => {
      if (!prevSet) return;
      updateSet(ex.id, set.id, {
        weight: prevSet.weight_kg !== null ? String(prevSet.weight_kg) : set.weight,
        reps: prevSet.reps !== null ? String(prevSet.reps) : set.reps,
      });
    };

    return (
      <div
        key={set.id}
        className="grid grid-cols-[2.25rem_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)_2rem] items-center gap-1.5"
      >
        {/* Set number or A1/A2 badge */}
        <div className="flex items-center justify-center">
          <span className="tabular-nums font-mono text-xs font-bold text-ink-2">
            {prefixBadge ?? setIdx + 1}
          </span>
        </div>

        {/* Previous record inline ghost hint (muted gray, 1-tap to fill!) */}
        <button
          type="button"
          disabled={!prevSet}
          onClick={fillFromPrev}
          title={prevSet ? "Tap to fill from previous workout" : undefined}
          className={cn(
            "tabular-nums flex h-10 items-center justify-center truncate rounded-lg px-1.5 text-xs transition-colors",
            prevSet
              ? "bg-surface-2/60 text-muted hover:bg-surface-3 hover:text-ink-2 active:scale-[0.98]"
              : "text-muted/45"
          )}
        >
          <span className="truncate">{prevLabel}</span>
        </button>

        {/* Weight (kg) */}
        <Input
          type="text"
          inputMode="decimal"
          aria-label={`Set ${setIdx + 1} weight in kg`}
          placeholder={
            prevSet?.weight_kg != null
              ? formatDecimal(prevSet.weight_kg, 1)
              : "kg"
          }
          value={set.weight}
          onChange={(e) => updateSet(ex.id, set.id, { weight: e.target.value })}
          className="tabular-nums h-10 px-2 text-center text-sm font-semibold"
        />

        {/* Reps */}
        <Input
          type="text"
          inputMode="numeric"
          aria-label={`Set ${setIdx + 1} reps`}
          placeholder={prevSet?.reps != null ? String(prevSet.reps) : "reps"}
          value={set.reps}
          onChange={(e) => updateSet(ex.id, set.id, { reps: e.target.value })}
          className="tabular-nums h-10 px-2 text-center text-sm font-semibold"
        />

        {/* Remove set */}
        <button
          type="button"
          onClick={() => removeSet(ex.id, set.id)}
          aria-label={`Remove set ${setIdx + 1}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted/70 hover:bg-rose-500/12 hover:text-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="space-y-4 p-4 sm:p-5">
        {/* Top Workout Metadata Card */}
        <div className="surface-card space-y-3 rounded-2xl p-3.5">
          <div className="flex items-center gap-2">
            <Input
              type="text"
              placeholder="Workout name (e.g. Push Day, Upper Body)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 flex-1 font-semibold"
            />
          </div>

          {/* Quick recent workout name chips */}
          {recentWorkoutNames.length > 0 && !name && (
            <div className="flex flex-wrap gap-1.5">
              {recentWorkoutNames.map((recent) => (
                <button
                  key={recent}
                  type="button"
                  onClick={() => setName(recent)}
                  className="rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                >
                  {recent}
                </button>
              ))}
            </div>
          )}

          {/* Duration + optional live session stopwatch */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative">
              <Input
                type="text"
                inputMode="numeric"
                placeholder="Duration"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="tabular-nums h-10 pr-11 text-sm"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted">
                min
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className={cn(
                  "tabular-nums flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
                  timerRunning
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-500"
                    : "border-line bg-surface-2 text-ink-2 hover:text-ink"
                )}
              >
                {timerRunning ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Play className="h-3 w-3 fill-current" />
                )}
                <span>
                  {elapsedSec > 0 ? formatDurationClock(elapsedSec) : "Timer"}
                </span>
              </button>
              {elapsedSec >= 60 && (
                <button
                  type="button"
                  onClick={() => {
                    setDurationMin(String(Math.round(elapsedSec / 60)));
                    setTimerRunning(false);
                  }}
                  className="h-10 rounded-xl bg-amber-500/15 px-2.5 text-xs font-semibold text-amber-500"
                >
                  Use
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Date & Description */}
          <button
            type="button"
            onClick={() => setShowMetaDetails((v) => !v)}
            className="flex w-full items-center justify-between pt-0.5 text-xs font-medium text-muted hover:text-ink-2"
          >
            <span>Date, time & notes (optional)</span>
            {showMetaDetails ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showMetaDetails && (
            <div className="space-y-2.5 border-t border-line pt-2.5">
              <Input
                type="datetime-local"
                value={performedAt}
                onChange={(e) => setPerformedAt(e.target.value)}
                className="tabular-nums h-10 text-sm"
              />
              <Textarea
                placeholder="Short workout notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[68px] text-sm"
              />
            </div>
          )}
        </div>

        {/* Exercises & Supersets List */}
        <div className="space-y-3.5">
          {blocks.map((block, bIdx) => {
            const isSuperset =
              Boolean(block.supersetGroupId) && block.items.length > 1;
            const isAlternating =
              isSuperset &&
              block.supersetGroupId &&
              Boolean(alternatingGroups[block.supersetGroupId]);

            if (isSuperset && block.supersetGroupId) {
              const gid = block.supersetGroupId;
              const maxRounds = Math.max(
                ...block.items.map((item) => item.exercise.sets.length),
                1
              );

              return (
                <div
                  key={gid}
                  className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-amber-500/[0.04] p-3 pl-4"
                >
                  {/* Visual left superset bracket rail */}
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-amber-500" />

                  {/* Superset header bar */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Superset {block.letter}</span>
                      <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px]">
                        {block.items.length} exercises
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAlternatingGroups((prev) => ({
                            ...prev,
                            [gid]: !prev[gid],
                          }))
                        }
                        className={cn(
                          "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors",
                          isAlternating
                            ? "border-amber-500/40 bg-amber-500/20 text-amber-500"
                            : "border-line bg-surface text-ink-2 hover:text-ink"
                        )}
                      >
                        {isAlternating ? (
                          <Repeat className="h-3 w-3" />
                        ) : (
                          <Layers className="h-3 w-3" />
                        )}
                        {isAlternating ? "Alternating" : "Stacked"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          addSupersetExercise(
                            block.items[block.items.length - 1].index
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-semibold text-ink-2 hover:text-ink"
                      >
                        <Plus className="h-3 w-3" />
                        Exercise
                      </button>
                    </div>
                  </div>

                  {/* Superset exercise names */}
                  {isAlternating ? (
                    <div className="space-y-3">
                      <div className="space-y-2.5 rounded-xl border border-line bg-surface p-3">
                        {block.items.map(({ exercise, index }, subIdx) => (
                          <div
                            key={exercise.id}
                            className={
                              subIdx > 0 ? "border-t border-line pt-2.5" : ""
                            }
                          >
                            {renderExerciseHeader(
                              exercise,
                              index,
                              `${block.letter}${subIdx + 1}`
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Alternating Rounds Table */}
                      <div className="space-y-2">
                        {Array.from({ length: maxRounds }).map((_, roundIdx) => (
                          <div
                            key={roundIdx}
                            className="rounded-xl border border-line bg-surface p-2.5"
                          >
                            <div className="mb-1.5 space-y-1">
                              <span className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-500">
                                Round {roundIdx + 1}
                              </span>
                              <div className="grid grid-cols-[2.25rem_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)_2rem] gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                                <span className="text-center">Ex</span>
                                <span className="text-center">Previous</span>
                                <span className="text-center">kg</span>
                                <span className="text-center">Reps</span>
                                <span />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              {block.items.map(({ exercise }, subIdx) => {
                                const set = exercise.sets[roundIdx];
                                if (!set) return null;
                                return renderSetRow(
                                  exercise,
                                  set,
                                  roundIdx,
                                  previousMatchByExId.get(exercise.id),
                                  `${block.letter}${subIdx + 1}`
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => addSupersetRound(gid)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Round {maxRounds + 1}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {block.items.map(({ exercise, index }, subIdx) => {
                        const prevRecord = previousMatchByExId.get(exercise.id);
                        return (
                          <div
                            key={exercise.id}
                            className="rounded-xl border border-line bg-surface p-3"
                          >
                            {renderExerciseHeader(
                              exercise,
                              index,
                              `${block.letter}${subIdx + 1}`
                            )}

                            {/* Column labels */}
                            <div className="mt-3 mb-1.5 grid grid-cols-[2.25rem_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)_2rem] gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                              <span className="text-center">Set</span>
                              <span className="text-center">Previous</span>
                              <span className="text-center">kg</span>
                              <span className="text-center">Reps</span>
                              <span />
                            </div>

                            <div className="space-y-1.5">
                              {exercise.sets.map((set, sIdx) =>
                                renderSetRow(exercise, set, sIdx, prevRecord)
                              )}
                            </div>

                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => addSet(exercise.id, false)}
                                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface-2 text-xs font-semibold text-ink-2 hover:bg-surface-3 hover:text-ink"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Add Set
                              </button>
                              <button
                                type="button"
                                onClick={() => addSet(exercise.id, true)}
                                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-line bg-surface-2 px-3 text-xs font-semibold text-ink-2 hover:bg-surface-3 hover:text-ink"
                              >
                                <Copy className="h-3 w-3" />
                                Copy Last
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // Standalone Exercise Card
            const { exercise, index } = block.items[0];
            const prevRecord = previousMatchByExId.get(exercise.id);

            return (
              <div
                key={exercise.id || bIdx}
                className="surface-card rounded-2xl p-3.5"
              >
                {renderExerciseHeader(exercise, index)}

                <div className="mt-3 mb-1.5 grid grid-cols-[2.25rem_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)_2rem] gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  <span className="text-center">Set</span>
                  <span className="text-center">Previous</span>
                  <span className="text-center">kg</span>
                  <span className="text-center">Reps</span>
                  <span />
                </div>

                <div className="space-y-1.5">
                  {exercise.sets.map((set, sIdx) =>
                    renderSetRow(exercise, set, sIdx, prevRecord)
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addSet(exercise.id, false)}
                    className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface-2 text-xs font-semibold text-ink-2 hover:bg-surface-3 hover:text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Set
                  </button>
                  <button
                    type="button"
                    onClick={() => addSet(exercise.id, true)}
                    className="flex h-9 items-center justify-center gap-1 rounded-xl border border-line bg-surface-2 px-3 text-xs font-semibold text-ink-2 hover:bg-surface-3 hover:text-ink"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Last
                  </button>
                </div>
              </div>
            );
          })}

          <Button
            id="add-gym-exercise-btn"
            type="button"
            variant="secondary"
            size="lg"
            onClick={addStandaloneExercise}
            className="w-full border-dashed"
          >
            <Plus className="h-4 w-4" />
            Add Exercise
          </Button>
        </div>
      </div>

      {/* Sticky save footer */}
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
          id="save-gym-workout-btn"
          type="submit"
          size="lg"
          disabled={saving}
          className="flex-1"
        >
          <Check className="h-4 w-4" />
          {saving
            ? "Saving..."
            : initialWorkout
            ? "Update Gym Session"
            : "Save Gym Session"}
        </Button>
      </div>
    </form>
  );
}
