"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Dumbbell,
  Home,
  LogOut,
  Moon,
  Plus,
  Scale,
  Sun,
} from "lucide-react";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { useTheme } from "@/components/layout/theme-provider";
import { cn } from "@/lib/utils";
import { AuthScreen } from "@/components/auth/auth-screen";
import { QuickLogSheet } from "@/components/layout/quick-log-sheet";
import { WorkoutLoggerModal } from "@/components/workouts/workout-logger-modal";
import { BodyLoggerSheet } from "@/components/body/body-logger-sheet";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { authLoading, user, dataLoading, signOut, setQuickLogOpen } =
    useFitnessStore();
  const { theme, toggleTheme } = useTheme();

  if (authLoading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface">
          <Activity className="h-6 w-6 animate-pulse text-amber-500" />
        </div>
        <p className="text-xs font-medium text-muted">Loading SportsWatching...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const navLeft = [
    { href: "/", label: "Home", icon: Home },
    { href: "/workouts", label: "Workouts", icon: Dumbbell },
  ];
  const navRight = [
    { href: "/body", label: "Body", icon: Scale },
    { href: "/progress", label: "Progress", icon: BarChart3 },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      {/* Sticky Compact Top Header */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/icons/icon-192.png"
              alt="SportsWatching"
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg"
            />
            <span className="text-sm font-extrabold tracking-tight text-ink">
              SportsWatching
            </span>
            {user.isDemo && (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-500">
                Preview
              </span>
            )}
          </Link>

          <div className="flex items-center gap-1">
            {dataLoading && (
              <span className="mr-1 text-[11px] font-medium text-muted">
                Syncing...
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title={`Sign out (${user.username})`}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-surface-2 hover:text-rose-500"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-4 pb-28">
        {children}
      </main>

      {/* Mobile-First Bottom Navigation Bar (4 primary tabs + center + quick action) */}
      <nav
        aria-label="Primary navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-lg"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 items-center px-2 pt-1.5 pb-1">
          {navLeft.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors",
                  active ? "text-ink" : "text-muted hover:text-ink-2"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform",
                    active && "scale-105 text-amber-500"
                  )}
                />
                <span>{label}</span>
              </Link>
            );
          })}

          {/* Center Prominent 1-Tap (+) Quick Action */}
          <div className="flex justify-center">
            <button
              id="nav-quick-log-btn"
              type="button"
              onClick={() => setQuickLogOpen(true)}
              aria-label="Log workout or body reading"
              className="flex h-12 w-12 -translate-y-2 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 transition-all hover:bg-amber-400 active:scale-95"
            >
              <Plus className="h-6 w-6 stroke-[2.6]" />
            </button>
          </div>

          {navRight.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors",
                  active ? "text-ink" : "text-muted hover:text-ink-2"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform",
                    active && "scale-105 text-amber-500"
                  )}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Global Logging Sheets & Modals */}
      <QuickLogSheet />
      <WorkoutLoggerModal />
      <BodyLoggerSheet />
    </div>
  );
}
