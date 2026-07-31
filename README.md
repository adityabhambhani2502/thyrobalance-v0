# ThyroBalance

Evidence-based levothyroxine dosing using TSH levels, body weight, and clinical guidelines. Built for medical professionals.

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** Supabase (Auth + Postgres + RLS)

## Setup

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
