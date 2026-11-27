"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  BodyMetric,
  BodyMetricInput,
  SportType,
  Workout,
  WorkoutInput,
} from "@/types/fitness";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  setSupabaseRuntimeConfig,
  type SupabaseRuntimeConfig,
} from "@/lib/supabase/client";
import {
  extractDisplayUsername,
  usernameToSyntheticEmail,
} from "@/lib/auth-helpers";
import {
  deleteBodyMetric,
  deleteWorkout,
  fetchAllData,
  saveBodyMetric,
  saveWorkout,
} from "@/lib/data/repository";
import { useToast } from "@/components/ui/toast";

const DEMO_SESSION_KEY = "sw_preview_session_v1";

export interface AuthUser {
  id: string;
  username: string;
  isDemo: boolean;
}

interface FitnessStoreValue {
  // Auth & configuration
  supabaseReady: boolean;
  authLoading: boolean;
  user: AuthUser | null;
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  signUp: (username: string, password: string) => Promise<{ error?: string; info?: string }>;
  enterDemoPreview: (username?: string) => void;
  signOut: () => Promise<void>;

  // Data
  dataLoading: boolean;
  workouts: Workout[];
  bodyMetrics: BodyMetric[];
  refreshData: () => Promise<void>;

  // CRUD
  upsertWorkout: (input: WorkoutInput) => Promise<Workout>;
  removeWorkout: (workoutId: string) => Promise<void>;
  upsertBodyMetric: (input: BodyMetricInput) => Promise<BodyMetric>;
  removeBodyMetric: (metricId: string) => Promise<void>;

  // Global quick-action sheets & modals
  quickLogOpen: boolean;
  setQuickLogOpen: (open: boolean) => void;
  loggerState: {
    open: boolean;
    sport: SportType;
    editingWorkout: Workout | null;
  };
  openNewWorkoutLogger: (sport: SportType) => void;
  openEditWorkoutLogger: (workout: Workout) => void;
  closeWorkoutLogger: () => void;

  bodyLoggerState: {
    open: boolean;
    editingMetric: BodyMetric | null;
  };
  openNewBodyLogger: () => void;
  openEditBodyLogger: (metric: BodyMetric) => void;
  closeBodyLogger: () => void;
}

const FitnessStoreContext = createContext<FitnessStoreValue | null>(null);

export function FitnessStoreProvider({
  children,
  supabaseConfig,
}: {
  children: React.ReactNode;
  supabaseConfig?: SupabaseRuntimeConfig;
}) {
  const { toast } = useToast();
  const supabaseReady = isSupabaseConfigured(supabaseConfig);

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);

  // Global modal states
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [loggerState, setLoggerState] = useState<{
    open: boolean;
    sport: SportType;
    editingWorkout: Workout | null;
  }>({ open: false, sport: "gym", editingWorkout: null });

  const [bodyLoggerState, setBodyLoggerState] = useState<{
    open: boolean;
    editingMetric: BodyMetric | null;
  }>({ open: false, editingMetric: null });

  // Bootstrap authentication state
  useEffect(() => {
    let mounted = true;
    if (supabaseConfig) {
      setSupabaseRuntimeConfig(supabaseConfig);
    }

    async function initAuth() {
      if (!supabaseReady) {
        const savedDemo = window.localStorage.getItem(DEMO_SESSION_KEY);
        if (savedDemo && mounted) {
          setUser({
            id: "demo-local-user",
            username: savedDemo,
            isDemo: true,
          });
        }
        if (mounted) setAuthLoading(false);
        return;
      }

      const supabase = getSupabaseBrowserClient(supabaseConfig);
      if (!supabase) {
        if (mounted) setAuthLoading(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (mounted) {
        if (session?.user) {
          setUser({
            id: session.user.id,
            username: extractDisplayUsername(
              session.user.email,
              session.user.user_metadata?.username as string | undefined
            ),
            isDemo: false,
          });
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      }

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        if (!mounted) return;
        if (nextSession?.user) {
          setUser({
            id: nextSession.user.id,
            username: extractDisplayUsername(
              nextSession.user.email,
              nextSession.user.user_metadata?.username as string | undefined
            ),
            isDemo: false,
          });
        } else {
          setUser(null);
          setWorkouts([]);
          setBodyMetrics([]);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }

    let cleanup: (() => void) | undefined;
    initAuth().then((fn) => {
      cleanup = fn;
    });

    return () => {
      mounted = false;
      cleanup?.();
    };
  }, [supabaseReady, supabaseConfig]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const data = await fetchAllData(user.isDemo);
      setWorkouts(data.workouts);
      setBodyMetrics(data.bodyMetrics);
    } catch (err) {
      console.error("Failed to fetch fitness data:", err);
      toast(
        err instanceof Error
          ? err.message
          : "Could not load your fitness data.",
        "error"
      );
    } finally {
      setDataLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    fetchAllData(user.isDemo)
      .then((data) => {
        if (cancelled) return;
        setWorkouts(data.workouts);
        setBodyMetrics(data.bodyMetrics);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch fitness data:", err);
        toast(
          err instanceof Error
            ? err.message
            : "Could not load your fitness data.",
          "error"
        );
      });

    return () => {
      cancelled = true;
    };
  }, [user, toast]);

  const signIn = useCallback(
    async (username: string, password: string): Promise<{ error?: string }> => {
      const supabase = getSupabaseBrowserClient(supabaseConfig);
      if (!supabase) {
        return { error: "Supabase environment variables are not configured." };
      }

      const email = usernameToSyntheticEmail(username);
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("invalid login")) {
          return { error: "Incorrect username or password." };
        }
        if (error.message.toLowerCase().includes("email not confirmed")) {
          return {
            error:
              "Disable 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email so username login works immediately.",
          };
        }
        return { error: error.message };
      }

      toast(`Welcome back, ${username.trim()}!`);
      return {};
    },
    [supabaseConfig, toast]
  );

  const signUp = useCallback(
    async (
      username: string,
      password: string
    ): Promise<{ error?: string; info?: string }> => {
      const supabase = getSupabaseBrowserClient(supabaseConfig);
      if (!supabase) {
        return { error: "Supabase environment variables are not configured." };
      }

      const trimmed = username.trim();
      const email = usernameToSyntheticEmail(trimmed);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: trimmed,
          },
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          return { error: "That username is already taken. Try signing in." };
        }
        return { error: error.message };
      }

      if (!data.session) {
        return {
          info: "Account created! Disable 'Confirm email' in Supabase Auth → Providers → Email (or confirm this user in Supabase Auth → Users), then sign in.",
        };
      }

      toast(`Account created! Let's get moving, ${trimmed}.`);
      return {};
    },
    [supabaseConfig, toast]
  );

  const enterDemoPreview = useCallback(
    (username = "Daniel") => {
      if (supabaseReady) return;
      const clean = username.trim() || "Daniel";
      window.localStorage.setItem(DEMO_SESSION_KEY, clean);
      setUser({
        id: "demo-local-user",
        username: clean,
        isDemo: true,
      });
      toast("Preview mode active (stored locally on this device)", "info");
    },
    [supabaseReady, toast]
  );

  const signOut = useCallback(async () => {
    if (user?.isDemo) {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
      setWorkouts([]);
      setBodyMetrics([]);
      toast("Exited preview mode", "info");
      return;
    }

    const supabase = getSupabaseBrowserClient(supabaseConfig);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setWorkouts([]);
    setBodyMetrics([]);
    toast("Signed out", "info");
  }, [supabaseConfig, user, toast]);

  const upsertWorkout = useCallback(
    async (input: WorkoutInput): Promise<Workout> => {
      if (!user) throw new Error("You must be signed in to save workouts.");
      const saved = await saveWorkout(input, user.id, user.isDemo);
      setWorkouts((prev) => {
        const exists = prev.some((w) => w.id === saved.id);
        const next = exists
          ? prev.map((w) => (w.id === saved.id ? saved : w))
          : [saved, ...prev];
        return next.sort(
          (a, b) =>
            new Date(b.performed_at).getTime() -
            new Date(a.performed_at).getTime()
        );
      });
      toast(input.id ? "Workout updated" : "Workout saved!");
      return saved;
    },
    [user, toast]
  );

  const removeWorkout = useCallback(
    async (workoutId: string) => {
      if (!user) return;
      await deleteWorkout(workoutId, user.isDemo);
      setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
      toast("Workout deleted", "info");
    },
    [user, toast]
  );

  const upsertBodyMetric = useCallback(
    async (input: BodyMetricInput): Promise<BodyMetric> => {
      if (!user) throw new Error("You must be signed in to save readings.");
      const saved = await saveBodyMetric(input, user.id, user.isDemo);
      setBodyMetrics((prev) => {
        const exists = prev.some((m) => m.id === saved.id);
        const next = exists
          ? prev.map((m) => (m.id === saved.id ? saved : m))
          : [saved, ...prev];
        return next.sort(
          (a, b) =>
            new Date(b.recorded_at).getTime() -
            new Date(a.recorded_at).getTime()
        );
      });
      toast(input.id ? "Body reading updated" : "Body reading saved!");
      return saved;
    },
    [user, toast]
  );

  const removeBodyMetric = useCallback(
    async (metricId: string) => {
      if (!user) return;
      await deleteBodyMetric(metricId, user.isDemo);
      setBodyMetrics((prev) => prev.filter((m) => m.id !== metricId));
      toast("Reading deleted", "info");
    },
    [user, toast]
  );

  const openNewWorkoutLogger = useCallback((sport: SportType) => {
    setQuickLogOpen(false);
    setLoggerState({ open: true, sport, editingWorkout: null });
  }, []);

  const openEditWorkoutLogger = useCallback((workout: Workout) => {
    setQuickLogOpen(false);
    setLoggerState({ open: true, sport: workout.sport, editingWorkout: workout });
  }, []);

  const closeWorkoutLogger = useCallback(() => {
    setLoggerState((prev) => ({ ...prev, open: false, editingWorkout: null }));
  }, []);

  const openNewBodyLogger = useCallback(() => {
    setQuickLogOpen(false);
    setBodyLoggerState({ open: true, editingMetric: null });
  }, []);

  const openEditBodyLogger = useCallback((metric: BodyMetric) => {
    setBodyLoggerState({ open: true, editingMetric: metric });
  }, []);

  const closeBodyLogger = useCallback(() => {
    setBodyLoggerState({ open: false, editingMetric: null });
  }, []);

  const value = useMemo<FitnessStoreValue>(
    () => ({
      supabaseReady,
      authLoading,
      user,
      signIn,
      signUp,
      enterDemoPreview,
      signOut,
      dataLoading,
      workouts,
      bodyMetrics,
      refreshData,
      upsertWorkout,
      removeWorkout,
      upsertBodyMetric,
      removeBodyMetric,
      quickLogOpen,
      setQuickLogOpen,
      loggerState,
      openNewWorkoutLogger,
      openEditWorkoutLogger,
      closeWorkoutLogger,
      bodyLoggerState,
      openNewBodyLogger,
      openEditBodyLogger,
      closeBodyLogger,
    }),
    [
      supabaseReady,
      authLoading,
      user,
      signIn,
      signUp,
      enterDemoPreview,
      signOut,
      dataLoading,
      workouts,
      bodyMetrics,
      refreshData,
      upsertWorkout,
      removeWorkout,
      upsertBodyMetric,
      removeBodyMetric,
      quickLogOpen,
      loggerState,
      openNewWorkoutLogger,
      openEditWorkoutLogger,
      closeWorkoutLogger,
      bodyLoggerState,
      openNewBodyLogger,
      openEditBodyLogger,
      closeBodyLogger,
    ]
  );

  return (
    <FitnessStoreContext.Provider value={value}>
      {children}
    </FitnessStoreContext.Provider>
  );
}

export function useFitnessStore() {
  const ctx = useContext(FitnessStoreContext);
  if (!ctx) {
    throw new Error("useFitnessStore must be used within FitnessStoreProvider");
  }
  return ctx;
}
