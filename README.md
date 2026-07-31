# ThyroBalance

A clinical decision-support tool for levothyroxine (thyroid hormone) dose titration. Built as a personal/portfolio project to explore rules-based clinical logic in a modern web stack — **not intended for real clinical use.**

## What it does

ThyroBalance helps simulate how a clinician might adjust a patient's thyroid medication dose based on lab results:

- **Patient roster** — add and manage patient records (name, age, etiology)
- **Visit tracking** — log TSH/FT4 labs, current dose, and clinical flags (pregnancy, weight gain, adherence issues) per visit
- **Dose calculator** — given a patient's labs and history, computes:
  - TSH status classification (elevated / low / normal vs. target range)
  - An etiology-based anchor dose range (mcg/kg), varying for Hashimoto's, post-thyroidectomy, and post-RAI patients
  - A recommended dose change, rounded to real tablet strengths (12.5–200 mcg)
  - Special-case handling for pregnancy (empiric ~30% increase), age ≥65 (capped, more conservative titration), weight gain, adherence/absorption issues, and TSH/FT4 discordance
  - A suggested recheck interval
- **Reminders** — generate a pre-filled email or SMS reminder for a patient's next recheck via `mailto:` / `sms:` links
- **Auth** — Supabase Auth with email/password sign-up and login

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com) — Auth + Postgres with RLS policies
- Deployed via [Vercel](https://vercel.com)

## Getting started

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `schema.sql`
3. Copy your project URL and anon key from **Settings → API**

### 2. Environment Variables

Create `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Deploy

Push to GitHub, then import the repo on [Vercel](https://vercel.com). Add the two env vars in **Settings → Environments → Production**.

## Row Level Security

All patient and visit data is scoped to the authenticated clinician via RLS policies. Each user can only read/write their own patients and visits. See `schema.sql` for the full policy definitions.

## Project structure

```
src/
  app/
    calculator/       # dose calculator page
    login/            # sign in / sign up
    patients/         # patient list + patient detail/visit history
  components/         # shared UI (AppShell, Header, ProtectedRoute, etc.)
  lib/
    calculateDose.ts  # core dosing logic
    storage.ts        # Supabase patient/visit CRUD
    AuthContext.tsx    # Supabase auth state
    supabaseClient.ts # Supabase client
    sendReminder.ts   # mailto/sms reminder builder
schema.sql            # Postgres schema + RLS policies
```

## Limitations

- Dose logic is a simplified rules engine for demonstration purposes and is **not validated for or intended to guide real patient care.**
