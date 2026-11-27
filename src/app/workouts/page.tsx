import { Suspense } from "react";
import { WorkoutsView } from "@/components/workouts/workouts-view";

export default function WorkoutsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 w-48 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-16 animate-pulse rounded-2xl bg-surface-2" />
          <div className="h-36 animate-pulse rounded-2xl bg-surface-2" />
        </div>
      }
    >
      <WorkoutsView />
    </Suspense>
  );
}
