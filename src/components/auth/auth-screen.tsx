"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Activity,
  Database,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  User,
} from "lucide-react";
import { useFitnessStore } from "@/lib/data/use-fitness-store";
import { validateCredentials } from "@/lib/auth-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export function AuthScreen() {
  const { supabaseReady, signIn, signUp, enterDemoPreview } = useFitnessStore();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const validationError = validateCredentials(username, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const res = await signIn(username, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUp(username, password);
        if (res.error) setError(res.error);
        if (res.info) {
          setInfo(res.info);
          setMode("signin");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 overflow-hidden rounded-2xl border border-line shadow-lg">
            <Image
              src="/icons/icon-192.png"
              alt="SportsWatching"
              width={68}
              height={68}
              priority
              className="h-[68px] w-[68px]"
            />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            SportsWatching
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Zero-friction training & body composition tracker
          </p>
        </div>

        {/* Auth Form */}
        {supabaseReady ? (
          <Card className="p-5">
            {/* Mode Switcher */}
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-surface-2 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfo(null);
                }}
                className={`h-9 rounded-lg text-sm font-semibold transition-all ${
                  mode === "signin"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setInfo(null);
                }}
                className={`h-9 rounded-lg text-sm font-semibold transition-all ${
                  mode === "signup"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="text-xs font-semibold uppercase tracking-wider text-ink-2"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="auth-username"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="username"
                    placeholder="daniel"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold uppercase tracking-wider text-ink-2"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "signin" ? "current-password" : "new-password"
                    }
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-11 pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-500 dark:text-rose-400">
                  {error}
                </div>
              )}

              {info && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-600 dark:text-emerald-400">
                  {info}
                </div>
              )}

              <Button
                id="auth-submit-btn"
                type="submit"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting
                  ? mode === "signin"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
              </Button>
            </form>
          </Card>
        ) : (
          <Card className="space-y-4 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Connect Supabase to Enable Cloud Sync
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">
                  Add{" "}
                  <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink">
                    NEXT_PUBLIC_SUPABASE_URL
                  </code>{" "}
                  and{" "}
                  <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </code>{" "}
                  in Vercel or{" "}
                  <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink">
                    .env.local
                  </code>{" "}
                  and run the SQL migration in{" "}
                  <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink">
                    supabase/migrations/001_initial_schema.sql
                  </code>
                  .
                </p>
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <Button
                id="enter-preview-btn"
                type="button"
                variant="amber"
                size="lg"
                className="w-full"
                onClick={() => enterDemoPreview("Daniel")}
              >
                <Sparkles className="h-4 w-4" />
                Open Interactive Local Preview
              </Button>
              <p className="mt-2 text-center text-[11px] text-muted">
                Preview saves locally in this browser until Supabase is linked.
              </p>
            </div>
          </Card>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-muted">
          <Activity className="h-3.5 w-3.5 text-emerald-500" />
          <span>Gym · Running · Swimming · Walking · Body</span>
        </div>
      </div>
    </div>
  );
}
