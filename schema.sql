-- Thyroid Dose Tracking App Schema
-- Paste this into the Supabase SQL Editor and run it.

-- ============================================================
-- 1. PATIENTS TABLE
-- ============================================================
create table patients (
  id          uuid primary key default gen_random_uuid(),
  clinician_id uuid references auth.users(id) not null,
  name        text not null,
  age         integer,
  email       text default '',
  phone       text default '',
  etiology    text, -- 'hashimoto', 'post_thyroidectomy', 'post_rai', 'other'
  created_at  timestamptz default now()
);

-- ============================================================
-- 2. VISITS TABLE
-- ============================================================
create table visits (
  id               uuid primary key default gen_random_uuid(),
  patient_id       uuid references patients(id) on delete cascade not null,
  tsh              numeric,
  ft4              numeric,
  current_dose     numeric,
  recommended_dose numeric,
  status           text, -- 'elevated', 'low', 'normal'
  recheck_date     date,
  is_pregnant      boolean default false,
  adherence_issue  boolean default false,
  weight_gain      boolean default false,
  notes            text,
  created_at       timestamptz default now()
);

-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on both tables (denies all access by default)
alter table patients enable row level security;
alter table visits enable row level security;

-- ---------- PATIENTS policies ----------

-- Clinicians can view their own patients
create policy "Clinicians can view own patients"
  on patients for select
  using ( clinician_id = auth.uid() );

-- Clinicians can insert patients they own
create policy "Clinicians can insert own patients"
  on patients for insert
  with check ( clinician_id = auth.uid() );

-- Clinicians can update their own patients
create policy "Clinicians can update own patients"
  on patients for update
  using ( clinician_id = auth.uid() );

-- Clinicians can delete their own patients
create policy "Clinicians can delete own patients"
  on patients for delete
  using ( clinician_id = auth.uid() );

-- ---------- VISITS policies ----------

-- Clinicians can view visits for their own patients
-- (join through patients to verify ownership)
create policy "Clinicians can view visits for own patients"
  on visits for select
  using (
    exists (
      select 1 from patients
      where patients.id = visits.patient_id
        and patients.clinician_id = auth.uid()
    )
  );

-- Clinicians can insert visits for their own patients
create policy "Clinicians can insert visits for own patients"
  on visits for insert
  with check (
    exists (
      select 1 from patients
      where patients.id = visits.patient_id
        and patients.clinician_id = auth.uid()
    )
  );

-- Clinicians can update visits for their own patients
create policy "Clinicians can update visits for own patients"
  on visits for update
  using (
    exists (
      select 1 from patients
      where patients.id = visits.patient_id
        and patients.clinician_id = auth.uid()
    )
  );

-- Clinicians can delete visits for their own patients
create policy "Clinicians can delete visits for own patients"
  on visits for delete
  using (
    exists (
      select 1 from patients
      where patients.id = visits.patient_id
        and patients.clinician_id = auth.uid()
    )
  );
