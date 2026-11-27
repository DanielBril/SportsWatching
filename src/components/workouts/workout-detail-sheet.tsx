"use client";

import React, { useState } from "react";
import {
  Calendar,
  Clock,
  Edit3,
  Link2,
  Trash2,
} from "lucide-react";
import { SPORT_META, type GymExercise, type Workout } from "@/types/fitness";
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  estimate1RM,
  formatDateWithTime,
  formatDecimal,
  formatDistance,
  formatDuration,
  formatGymSetCompact,
  formatRunPaceFromSpeed,
  formatSwimPace,
} from "@/lib/utils";
import { DialogSheet } from "@/components/ui/dialog-sheet";
import { Button } from "@/components/ui/button";
import { SportBadge } from "@/components/workouts/sport-badge";

interface WorkoutDetailSheetProps {
  workout: Workout | null;
  onClose: () => void;
  onEdit: (workout: Workout) => void;
  onDelete: (workoutId: string) => Promise<void>;
}

interface ExerciseDisplayGroup {
  supersetGroupId: string | null;
  labelLetter: string | null;
  exercises: GymExercise[];
}

function groupExercisesForDisplay(
  exercises: GymExercise[]
): ExerciseDisplayGroup[] {
  const groups: ExerciseDisplayGroup[] = [];
  const letterMap = new Map<string, string>();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  for (const ex of exercises) {
    if (!ex.superset_group_id) {
      groups.push({
        supersetGroupId: null,
        labelLetter: null,
        exercises: [ex],
      });
      continue;
    }

    let letter = letterMap.get(ex.superset_group_id);
    if (!letter) {
      letter = letters[letterMap.size % letters.length];
      letterMap.set(ex.superset_group_id, letter);
    }

    const last = groups[groups.length - 1];
    if (last && last.supersetGroupId === ex.superset_group_id) {
      last.exercises.push(ex);
    } else {
      groups.push({
        supersetGroupId: ex.superset_group_id,
        labelLetter: letter,
        exercises: [ex],
      });
    }
  }

  return groups;
}

export function WorkoutDetailSheet({
  workout,
  onClose,
  onEdit,
  onDelete,
}: WorkoutDetailSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!workout) return null;

  const meta = SPORT_META[workout.sport];
  const title = workout.name?.trim() || `${meta.label} Session`;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(workout.id);
      setConfirmDelete(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const renderStatTile = (label: string, value: string, sub?: string | null) => (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
        {label}
      </div>
      <div className="tabular-nums mt-1 text-lg font-bold text-ink">
        {value}
      </div>
      {sub && <div className="tabular-nums mt-0.5 text-xs text-ink-2">{sub}</div>}
    </div>
  );

  const gymGroups =
    workout.sport === "gym" && workout.exercises
      ? groupExercisesForDisplay(workout.exercises)
      : [];

  const totalVolume =
    workout.sport === "gym" ? calculateWorkoutVolume(workout.exercises) : 0;

  return (
    <DialogSheet
      open={Boolean(workout)}
      onClose={() => {
        setConfirmDelete(false);
        onClose();
      }}
      title={title}
      subtitle={formatDateWithTime(workout.performed_at)}
      headerRight={<SportBadge sport={workout.sport} compact />}
    >
      <div className="space-y-4 p-4 sm:p-5">
        {/* Top meta row */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted" />
            {new Date(workout.performed_at).toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          {workout.duration_seconds !== null && workout.duration_seconds > 0 && (
            <span className="tabular-nums inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-muted" />
              {formatDuration(workout.duration_seconds)}
            </span>
          )}
        </div>

        {/* Sport-specific metrics grid */}
        {workout.sport === "running" && (
          <div className="grid grid-cols-2 gap-2.5">
            {workout.distance_meters !== null &&
              renderStatTile(
                "Distance",
                formatDistance(workout.distance_meters, "km")
              )}
            {workout.duration_seconds !== null &&
              renderStatTile("Duration", formatDuration(workout.duration_seconds))}
            {workout.avg_speed_kmh !== null &&
              renderStatTile(
                "Avg Speed",
                `${formatDecimal(workout.avg_speed_kmh, 1)} km/h`,
                formatRunPaceFromSpeed(workout.avg_speed_kmh)
              )}
            {workout.avg_heart_rate !== null &&
              renderStatTile("Avg Heart Rate", `${workout.avg_heart_rate} bpm`)}
          </div>
        )}

        {workout.sport === "walking" && (
          <div className="grid grid-cols-2 gap-2.5">
            {workout.distance_meters !== null &&
              renderStatTile(
                "Distance",
                formatDistance(workout.distance_meters, "km")
              )}
            {workout.duration_seconds !== null &&
              renderStatTile("Duration", formatDuration(workout.duration_seconds))}
            {workout.calories !== null &&
              renderStatTile("Est. Calories", `${workout.calories} kcal`)}
          </div>
        )}

        {workout.sport === "swimming" && (
          <div className="grid grid-cols-2 gap-2.5">
            {workout.distance_meters !== null &&
              renderStatTile(
                "Distance",
                formatDistance(workout.distance_meters, "m")
              )}
            {workout.duration_seconds !== null &&
              renderStatTile("Duration", formatDuration(workout.duration_seconds))}
            {workout.avg_pace_sec_100m !== null &&
              renderStatTile(
                "Avg Pace",
                formatSwimPace(workout.avg_pace_sec_100m)
              )}
            {workout.avg_swolf !== null &&
              renderStatTile("Avg SWOLF", formatDecimal(workout.avg_swolf, 1))}
            {workout.avg_heart_rate !== null &&
              renderStatTile("Avg Heart Rate", `${workout.avg_heart_rate} bpm`)}
          </div>
        )}

        {workout.sport === "gym" && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {renderStatTile(
                "Duration",
                formatDuration(workout.duration_seconds)
              )}
              {renderStatTile(
                "Exercises",
                String(workout.exercises?.length ?? 0)
              )}
              {renderStatTile(
                "Volume",
                totalVolume > 0
                  ? `${Math.round(totalVolume).toLocaleString("en-US")} kg`
                  : "—"
              )}
            </div>

            {gymGroups.length > 0 ? (
              <div className="space-y-3">
                {gymGroups.map((group, gIdx) => {
                  const isSuperset =
                    Boolean(group.supersetGroupId) &&
                    group.exercises.length > 1;
                  return (
                    <div
                      key={gIdx}
                      className={
                        isSuperset
                          ? "rounded-2xl border border-amber-500/30 bg-amber-500/[0.04] p-3"
                          : ""
                      }
                    >
                      {isSuperset && (
                        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-500">
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Superset {group.labelLetter}</span>
                        </div>
                      )}
                      <div className="space-y-2.5">
                        {group.exercises.map((ex, exIdx) => {
                          const best1rm = ex.sets
                            .map((s) => estimate1RM(s.weight_kg, s.reps))
                            .filter((x): x is number => x !== null)
                            .reduce<number | null>(
                              (max, cur) =>
                                max === null || cur > max ? cur : max,
                              null
                            );
                          const exVol = calculateExerciseVolume(ex.sets);

                          return (
                            <div
                              key={ex.id}
                              className="rounded-xl border border-line bg-surface p-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  {isSuperset && group.labelLetter && (
                                    <span className="inline-flex h-5 items-center rounded-md bg-amber-500/15 px-1.5 font-mono text-[11px] font-bold text-amber-500">
                                      {group.labelLetter}
                                      {exIdx + 1}
                                    </span>
                                  )}
                                  <h4 className="text-sm font-bold text-ink">
                                    {ex.name}
                                  </h4>
                                </div>
                                {best1rm && (
                                  <span className="tabular-nums text-[11px] font-medium text-muted">
                                    Est 1RM: {formatDecimal(best1rm, 1)} kg
                                  </span>
                                )}
                              </div>

                              {ex.sets.length > 0 && (
                                <div className="mt-2.5 space-y-1">
                                  {ex.sets.map((s) => (
                                    <div
                                      key={s.id}
                                      className="flex items-center justify-between rounded-lg bg-surface-2/70 px-2.5 py-1.5 text-xs"
                                    >
                                      <span className="font-mono text-muted">
                                        Set {s.set_number}
                                      </span>
                                      <span className="tabular-nums font-semibold text-ink">
                                        {formatGymSetCompact(s)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {(exVol > 0 || ex.notes) && (
                                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                                  <span className="truncate">{ex.notes || ""}</span>
                                  {exVol > 0 && (
                                    <span className="tabular-nums shrink-0">
                                      Vol: {Math.round(exVol).toLocaleString("en-US")} kg
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                No exercises recorded for this session.
              </p>
            )}
          </div>
        )}

        {/* Notes / Description */}
        {workout.description && (
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Notes
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {workout.description}
            </p>
          </div>
        )}

        {/* Action footer */}
        <div className="safe-bottom flex items-center gap-2.5 border-t border-line pt-3">
          {!confirmDelete ? (
            <>
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  onClose();
                  onEdit(workout);
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit Session
              </Button>
              <Button
                type="button"
                variant="danger"
                size="icon"
                aria-label="Delete workout"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5">
              <span className="text-xs font-semibold text-rose-500 dark:text-rose-400">
                Delete this workout permanently?
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DialogSheet>
  );
}
