"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  fullHeight?: boolean;
  className?: string;
}

/**
 * Responsive mobile-first Bottom Sheet (slides up on mobile, centered modal on desktop).
 */
export function DialogSheet({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
  fullHeight = false,
  className,
}: DialogSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={cn(
          "animate-sheet-up relative z-10 flex w-full max-w-lg flex-col overflow-hidden border border-line bg-canvas shadow-2xl",
          fullHeight
            ? "h-[94dvh] rounded-t-3xl sm:h-auto sm:max-h-[90dvh] sm:rounded-3xl"
            : "max-h-[90dvh] rounded-t-3xl sm:rounded-3xl",
          className
        )}
      >
        {/* Drag handle indicator on mobile */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-line-strong" />
        </div>

        {(title || headerRight) && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="min-w-0">
              {title && (
                <h2 className="truncate text-base font-bold tracking-tight text-ink">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="truncate text-xs text-ink-2">{subtitle}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerRight}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
