# Personal Fitness & Body Tracker — Project Plan (`PLAN.md`)

> **Context for AI / Developer:** This document captures the full product vision, user context, UX requirements, data model, and build plan for a personal, mobile-first fitness and body-composition tracking web app. It is designed to be hosted on **GitHub** and deployed on **Vercel**.

---

## 1. Background & Product Philosophy

* **Who it's for:** A single user getting back into a consistent morning training routine (gym near the office before a 9:30 AM workday) and weight-loss journey after a short break.
* **Primary device:** **Mobile phone** (used at the gym, after runs/walks/swims, and when logging smartwatch body readings). Desktop should work cleanly, but **every screen must be designed mobile-first**.
* **Core UX Rule — Zero Friction:**
  * **No field is mandatory.** Every input across all sports and body logs must be optional. A user should be able to save a workout with just a sport + duration, or just a name, without fighting validation errors.
  * **Fast thumb-friendly entry:** Large tap targets, numeric keypads (`inputMode="decimal"` / `inputMode="numeric"`), minimal typing, and smart defaults (e.g., today's date/time pre-filled).
  * **Instant motivation:** Always surface the latest results per sport and clear progress graphs so the user can see momentum building over time.

---

## 2. Core Features & Functional Requirements

### 2.1 Tracked Sports (v1)

All workouts share optional base metadata: `date`, `sport_type`, `duration` (minutes/seconds), and `description` (short note). Every field below is **optional**.

#### A. Gym
* **Workout info:** Workout name (e.g., "Push Day", "Upper Body"), duration (how long it was), short description.
* **Exercises & Sets:**
  * Add exercises by name (with autocomplete suggestions from previously logged exercises).
  * For each exercise, log multiple sets with **reps** and **weight** (kg).
* **Supersets:**
  * Support grouping 2 or more exercises into a **superset** (e.g., Exercise A + Exercise B visually linked with a subtle bracket/badge and color accent).
  * Allow easily logging alternating sets or filling in both exercises cleanly.
* **Previous-Record Inline Hints (Key UX Feature):**
  * When typing or selecting an exercise name that matches (exact or similar/fuzzy match) an exercise from recent previous workouts, **automatically display the latest previous workout's sets (reps & weight) inline in a subtle grayish/muted color** (e.g., right next to or inside each set row).
  * Goal: The user never has to leave the active workout or scroll back through history to remember what weight/reps they did last time.
* **Flexible Logging Flow:**
  * Must feel effortless both **during** a workout (tap to log set-by-set, quick `+ Add Set`, one-tap button to copy previous set's weight/reps) and **at the end** of an exercise (quickly tab through reps & weight fields).

#### B. Walking
* Time / duration
* Distance (km)
* Approximate calories
* Short description

#### C. Running
* Distance (km)
* Time / duration
* Average heart rate (bpm)
* Average speed (km/h — optionally allow displaying/deriving pace too if helpful, while keeping avg speed primary)
* Short description

#### D. Swimming
* Time / duration
* Distance (m)
* Average pace (e.g., min/100m)
* Average SWOLF
* Average heart rate (bpm)
* Short description

---

### 2.2 Latest Results per Sport
* Each sport (Gym, Walking, Running, Swimming) has a dedicated view or tab showing:
  * **Latest workout summary** right at the top (key stats at a glance).
  * Chronological history list of past sessions (tappable to view details, edit, or delete).

---

### 2.3 Analytics & Progress Graphs
* **Weekly Activity Graph (Dashboard):**
  * Shows training activity for **each day of the week** (7-day bar/stacked chart, color-coded by sport — Gym, Running, Walking, Swimming).
  * Includes week-by-week navigation (this week, last week, etc.) and quick weekly totals (total sessions, total time).
* **Per-Sport Progress Over Time:**
  * Interactive line/bar charts for each sport so the user can see if they are improving.
  * **User-selectable metric dropdown/pills** for each sport:
    * **Walking:** Distance, Duration, Calories
    * **Running:** Distance, Duration, Avg Speed, Avg Heart Rate
    * **Swimming:** Distance, Duration, Avg Pace, Avg SWOLF, Avg Heart Rate
    * **Gym:** Select a specific exercise to graph Max Weight, Estimated 1RM, or Total Volume over time — plus overall Gym Workout Duration over time.
  * **Time range selector:** e.g., `1M`, `3M`, `6M`, `All`.

---

### 2.4 Body Composition Tracking (Smartwatch Data)
* Dedicated **Body** section to log readings from the user's smartwatch (all fields optional per entry):
  * **Weight** (kg)
  * **Muscle mass** (kg)
  * **Fat mass** (kg)
  * **Body fat percentage** (%)
  * Date (defaults to today) & optional short note
* **Body Progress View:**
  * Latest snapshot cards showing current values + change compared to previous entry / 30 days ago.
  * Interactive **over-time graph** where the user can choose which body metric(s) to plot (Weight, Muscle Mass, Fat Mass, Fat %) across selectable time ranges.

---

## 3. Mobile-First UI / Navigation Architecture

* **Bottom Navigation Bar** (4 primary tabs for easy thumb reach):
  1. **Home / Dashboard:** Weekly day-by-day training graph, quick "+ Log Workout" CTA, and compact "Latest Results" cards for each sport.
  2. **Workouts (Sports):** Quick filter tabs (`Gym` | `Running` | `Swimming` | `Walking`) showing latest results, history, and sport-specific progress graphs.
  3. **Body:** Quick log button + latest smartwatch body stats + body progress graph.
  4. **Progress / Analytics:** Full-screen interactive charts across sports & body metrics (or embedded cleanly into each sport/body tab so graphs are always 1 tap away).
* **Floating or Prominent `+` Action:** 1 tap from anywhere to start logging a workout (pick sport → start logging immediately).
* **Design Style:** Clean, high-contrast modern mobile UI (dark mode default or toggleable, great readability in gym lighting, muted gray `#888`/`text-muted-foreground` for previous-record ghost hints, distinct accent colors per sport).
* **PWA Support:** Include a `manifest.json` and app icons so the user can **"Add to Home Screen"** on iOS/Android for a full-screen native-app feel.

---

## 4. Tech Stack & Confirmed Decisions (GitHub + Vercel Ready)

* **Units (Confirmed):** Metric throughout — **kg** (gym weights, body weight, muscle mass, fat mass), **km** & **km/h** (walking/running distance & speed), **meters** & **min/100m** (swimming distance & pace).
* **Database (Confirmed):** **Supabase (PostgreSQL)** with Row Level Security (RLS) enabled.
* **Authentication (Confirmed):** **Username + password** login only (no Google / OAuth).
  * *Implementation note for Supabase Auth:* Present a clean `Username` + `Password` form in the UI and map the username internally to a synthetic email (e.g., `<username>@fitness.local`) with email confirmation disabled in Supabase, so standard Supabase Auth + RLS + long-lived mobile sessions work seamlessly without needing OAuth or email verification.

| Layer | Stack | Why |
| :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + TypeScript** | Native Vercel support, fast mobile UX, API routes / Server Actions in one repo. |
| **Styling & UI** | **Tailwind CSS + shadcn/ui + Lucide Icons** | Rapid, clean, accessible mobile components. |
| **Charts** | **Recharts** | Clean responsive SVG charts that work well on mobile touch screens. |
| **Database & Auth** | **Supabase (PostgreSQL + Auth + RLS)** | Persistent cloud storage, built-in auth with persistent phone sessions, free tier, easy Vercel integration. |
| **Hosting & CI** | **GitHub → Vercel** | Automatic deploys on `git push`. |

---

## 5. Proposed Database Schema

All measurement columns are **nullable** to strictly honor the "no field is mandatory" rule.

```sql
-- 1. Core workouts table (all 4 sports)
workouts (
  id                uuid primary key,
  user_id           uuid not null,
  sport             text not null, -- 'gym' | 'walking' | 'running' | 'swimming'
  performed_at      timestamptz not null default now(),
  name              text,          -- primarily for gym, optional for all
  duration_seconds  int,           -- stored in seconds for accurate math/charting
  description       text,

  -- Cardio / sport-specific optional metrics
  distance_meters   numeric,       -- stored in meters (display as km for run/walk, m for swim)
  calories          int,           -- walking (or optional for others)
  avg_heart_rate    int,           -- running, swimming
  avg_speed_kmh     numeric,       -- running
  avg_pace_sec_100m int,           -- swimming (seconds per 100m, formatted as mm:ss)
  avg_swolf         numeric,       -- swimming

  created_at        timestamptz default now()
)

-- 2. Gym exercises inside a gym workout
gym_exercises (
  id                uuid primary key,
  workout_id        uuid references workouts(id) on delete cascade,
  name              text not null,
  normalized_name   text not null, -- lowercased/trimmed for fuzzy matching previous records
  order_index       int not null,
  superset_group_id uuid,          -- null if standalone; shared UUID if grouped in a superset
  notes             text
)

-- 3. Individual sets inside a gym exercise
gym_sets (
  id                uuid primary key,
  exercise_id       uuid references gym_exercises(id) on delete cascade,
  set_number        int not null,
  reps              int,           -- nullable
  weight_kg         numeric,       -- nullable
  completed         boolean default true
)

-- 4. Body composition logs (from smartwatch)
body_metrics (
  id                uuid primary key,
  user_id           uuid not null,
  recorded_at       timestamptz not null default now(),
  weight_kg         numeric,
  muscle_mass_kg    numeric,
  fat_mass_kg       numeric,
  body_fat_pct      numeric,
  notes             text,
  created_at        timestamptz default now()
)
```

### Fuzzy Matching Logic for Previous Gym Records
* Maintain a normalized form of exercise names (`trim().toLowerCase()`, collapsing extra spaces).
* When the user types an exercise name (e.g., `"bench"` or `"Incline DB Press"`), query recent `gym_exercises` for the user using substring / trigram similarity (`ILIKE` or client-side fuzzy match like Fuse.js over the user's distinct exercise list).
* Fetch the **most recent completed workout's sets** for the matched exercise and render them inline in muted gray next to each set row (e.g., `Prev: 10 × 60 kg`), plus an optional tap-to-fill shortcut.

---

## 6. Phased Implementation Roadmap

1. **Phase 1 — Foundation & Mobile Shell**
   * Initialize Next.js (TypeScript, Tailwind, shadcn/ui) + **Supabase** client & SQL schema with Row Level Security (RLS).
   * Implement **username + password** authentication (mapped to Supabase Auth with persistent sessions so the phone stays logged in).
   * Build the mobile-first layout, bottom navigation bar, and PWA manifest.
2. **Phase 2 — Cardio Logging (Walking, Running, Swimming) & Latest Results**
   * Build quick-log forms where every field is optional and inputs use mobile numeric keypads.
   * Build per-sport views displaying the latest workout card + full history (view/edit/delete).
3. **Phase 3 — Gym Workout Logger**
   * Build dynamic exercise & set logger supporting both set-by-set and end-of-exercise entry.
   * Add **Superset grouping** (link/unlink exercises into a superset with clear visual grouping).
   * Implement **similar-exercise matching** to show previous workout sets in grayish inline text.
4. **Phase 4 — Body Composition Section**
   * Build smartwatch body-metric logger (weight, muscle mass, fat mass, body fat %).
   * Build latest stats summary cards and selectable over-time trend graph.
5. **Phase 5 — Graphs & Weekly Dashboard**
   * Build the **Weekly Training Graph** (day-by-day activity breakdown by sport with week switcher).
   * Build **Per-Sport Progress Over Time** charts with metric picker and time-range filters (including per-exercise progression for Gym).
6. **Phase 6 — Polish & Deploy**
   * Test mobile ergonomics (touch targets, keyboard behavior, loading/empty states).
   * Connect repo to **GitHub** and deploy to **Vercel** with environment variables configured.

---

## 7. Possible Future Additions (Out of Scope for v1)
* Food / calorie & protein tracking
* Smoke-free streak / daily habit tracker
* Gym workout templates (e.g., "Start Push Day" pre-loaded with exercises)
* Rest timer between sets
* Data export (CSV / JSON)
