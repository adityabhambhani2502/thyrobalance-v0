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
- **Auth** — simple email/password sign-up and login to gate access to the app

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com) (`@supabase/supabase-js`) — schema and RLS policies defined, see note below
- Deployed via [Vercel](https://vercel.com)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

A demo account (`demo@thyrobalance.com` / `demo123`) is auto-seeded on first load.

### Optional: Supabase setup

`schema.sql` contains the intended production schema — `patients` and `visits` tables with row-level security scoped per clinician (`auth.uid()`). To use it:

1. Create a Supabase project
2. Run `schema.sql` in the Supabase SQL editor
3. Add your project URL/anon key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`

##  Current state / limitations

This is a work-in-progress prototype, not a production app:

- **Auth and data storage currently run entirely in the browser** (`localStorage`/`sessionStorage`), not through Supabase — the schema and RLS policies above are written but not yet wired into the app.
- Password "hashing" is a simple non-cryptographic checksum — fine for a local demo, not real security.
- No server, no real persistence across devices/browsers, no data encryption.
- Dose logic is a simplified rules engine for demonstration purposes and is **not validated for or intended to guide real patient care.**

## Project structure
src/
  app/
    calculator/     # dose calculator page
    login/          # sign in / sign up
    patients/        # patient list + patient detail/visit history
  components/       # shared UI (AppShell, Header, ProtectedRoute, etc.)
  lib/
    calculateDose.ts   # core dosing logic
    storage.ts          # local patient/visit persistence
    AuthContext.tsx      # local auth state
    supabaseClient.ts    # Supabase client (not yet used by storage/auth)
    sendReminder.ts       # mailto/sms reminder builder
schema.sql            # intended Postgres schema + RLS policies for Supabase
## Roadmap ideas

- [ ] Wire `AuthContext` and `storage.ts` to real Supabase auth + tables
- [ ] Multi-clinician support with proper data isolation
- [ ] Export visit history / dose history as PDF
