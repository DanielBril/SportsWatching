import React from "react";
import { Dumbbell, Footprints, Waves, Zap } from "lucide-react";
import { SPORT_META, type SportType } from "@/types/fitness";
import { cn } from "@/lib/utils";

export function SportIcon({
  sport,
  className = "h-4 w-4",
}: {
  sport: SportType;
  className?: string;
}) {
  switch (sport) {
    case "gym":
      return <Dumbbell className={className} />;
    case "running":
      return <Zap className={className} />;
    case "swimming":
      return <Waves className={className} />;
    case "walking":
      return <Footprints className={className} />;
  }
}

export function SportBadge({
  sport,
  compact = false,
  className,
}: {
  sport: SportType;
  compact?: boolean;
  className?: string;
}) {
  const meta = SPORT_META[sport];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs font-semibold",
        meta.softBg,
        meta.textClass,
        meta.borderClass,
        className
      )}
    >
      <SportIcon sport={sport} className="h-3.5 w-3.5" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function SportIconBox({
  sport,
  size = "md",
  className,
}: {
  sport: SportType;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const meta = SPORT_META[sport];
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-12 w-12 rounded-2xl"
      : "h-10 w-10 rounded-xl";
  const iconDims =
    size === "sm"
      ? "h-4 w-4"
      : size === "lg"
      ? "h-6 w-6"
      : "h-5 w-5";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center border",
        dims,
        meta.softBg,
        meta.textClass,
        meta.borderClass,
        className
      )}
    >
      <SportIcon sport={sport} className={iconDims} />
    </div>
  );
}
