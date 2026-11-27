"use client";

import React from "react";
import { SPORT_META } from "@/types/fitness";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { DialogSheet } from "@/components/ui/dialog-sheet";
import { SportBadge } from "@/components/workouts/sport-badge";
import { GymLoggerForm } from "@/components/workouts/gym-logger-form";
import { CardioLoggerForm } from "@/components/workouts/cardio-logger-form";

export function WorkoutLoggerModal() {
  const {
    workouts,
    loggerState,
    closeWorkoutLogger,
    upsertWorkout,
  } = useFitnessStore();

  const { open, sport, editingWorkout } = loggerState;
  const meta = SPORT_META[sport];

  return (
    <DialogSheet
      open={open}
      onClose={closeWorkoutLogger}
      fullHeight={sport === "gym"}
      title={
        editingWorkout
          ? `Edit ${meta.label} Session`
          : `Log ${meta.label}`
      }
      headerRight={<SportBadge sport={sport} compact />}
    >
      {open &&
        (sport === "gym" ? (
          <GymLoggerForm
            key={editingWorkout?.id ?? "new-gym"}
            allWorkouts={workouts}
            initialWorkout={editingWorkout}
            onCancel={closeWorkoutLogger}
            onSave={async (input) => {
              await upsertWorkout(input);
              closeWorkoutLogger();
            }}
          />
        ) : (
          <CardioLoggerForm
            key={editingWorkout?.id ?? `new-${sport}`}
            sport={sport}
            initialWorkout={editingWorkout}
            onCancel={closeWorkoutLogger}
            onSave={async (input) => {
              await upsertWorkout(input);
              closeWorkoutLogger();
            }}
          />
        ))}
    </DialogSheet>
  );
}
