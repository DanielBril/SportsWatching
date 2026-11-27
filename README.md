# SportsWatching — Personal Fitness & Body Composition Tracker

A mobile-first, zero-friction personal fitness and smartwatch body-composition tracker built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase (PostgreSQL + Auth + RLS)**.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDanielBril%2FSportsWatching&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY&project-name=sportswatching)

---

## Features

- **Zero-Friction Logging:** Every measurement field across all sports and body logs is optional — save a workout in seconds with mobile numeric keypads and smart defaults.
- **4 Tracked Sports (Metric Units):**
  - **Gym:** Dynamic exercises & sets (reps & kg), **Superset grouping** with visual rails + **Alternating Round-by-Round** mode, exercise autocomplete, optional live timer, and **inline previous-workout ghost hints** (fuzzy-matched via Fuse.js + 1-tap fill).
  - **Running:** Distance (km), duration, avg heart rate (bpm), avg speed (km/h) with live derived pace (`/km`).
  - **Swimming:** Duration, distance (m), avg pace (`min:sec /100m`), avg SWOLF, avg heart rate (bpm).
  - **Walking:** Duration, distance (km), approximate calories (kcal).
- **Body Composition (Smartwatch):** Log Weight (kg), Muscle Mass (kg), Fat Mass (kg), and Body Fat (%) with 2×2 snapshot cards (delta vs previous entry & vs 30 days ago) and multi-metric over-time graphs.
- **Analytics & Progress:**
  - **Weekly Activity Graph:** 7-day stacked chart color-coded by sport with week-by-week navigation and Minutes/Sessions toggle.
  - **Per-Sport Progress Over Time:** Selectable metric pills and `1M` / `3M` / `6M` / `All` ranges, including per-exercise Gym progression (Max Weight, Estimated 1RM, Total Volume) and overall Gym duration.
- **Mobile-First PWA:** Bottom thumb navigation + 1-tap center `+` action, dark mode default (with light toggle), and `manifest.json` + icons for **Add to Home Screen** on iOS and Android.
- **Simple Username + Password Auth:** Clean username/password login mapped internally to `<username>@fitness.local` on Supabase Auth with Row Level Security (RLS) and persistent mobile sessions.

---

## Deploy to Vercel + Connect Supabase

### 1. Create / Connect Supabase
1. Create a free project at [supabase.com](https://supabase.com/dashboard) (or attach it directly via the **Vercel Supabase Marketplace Integration** during step 2).
2. Open **SQL Editor** in your Supabase Dashboard and execute the full migration file:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
3. Enable instant Username + Password sign-up:
   - Go to **Authentication → Providers → Email** in Supabase Dashboard.
   - Toggle **OFF** *"Confirm email"* and click **Save** (this allows synthetic `<username>@fitness.local` accounts to sign in immediately without email verification).

### 2. Deploy on Vercel
1. Click the **Deploy with Vercel** button above (or go to [vercel.com/new](https://vercel.com/new) and import `DanielBril/SportsWatching`).
2. Add the two Supabase environment variables (from Supabase **Project Settings → API**, or automatically via Vercel's Supabase integration):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Click **Deploy**. Every future `git push` to `main` deploys automatically.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
npm run dev
```

### Scripts

- `npm run dev` — Start local development server
- `npm run build` — Create production build
- `npm run lint` — Run ESLint
- `npm test` — Run unit test suite (Vitest)
