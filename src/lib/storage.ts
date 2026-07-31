"use client";

import { supabase } from "@/lib/supabaseClient";

export interface Patient {
  id: string;
  name: string;
  age: number | null;
  email: string;
  phone: string;
  etiology: string | null;
  created_at: string;
}

export interface Visit {
  id: string;
  patient_id: string;
  tsh: number | null;
  ft4: number | null;
  current_dose: number | null;
  recommended_dose: number | null;
  status: string | null;
  recheck_date: string | null;
  is_pregnant: boolean;
  adherence_issue: boolean;
  weight_gain: boolean;
  notes: string | null;
  created_at: string;
}

export async function getAllPatients(): Promise<Patient[]> {
  const { data, error } = await supabase
    .from("patients")
    .select("*")
    .order("name", { ascending: true });
  if (error || !data) return [];
  return data;
}

export async function getPatient(id: string): Promise<Patient | null> {
  const { data, error } = await supabase
    .from("patients")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !data) return null;
  return data;
}

export async function addPatient(
  name: string,
  age: number | null,
  etiology: string | null,
  email: string = "",
  phone: string = ""
): Promise<Patient | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("patients")
    .insert({
      name,
      age,
      etiology,
      email,
      phone,
      clinician_id: user.id,
    })
    .select()
    .single();
  if (error || !data) return null;
  return data;
}

export async function getVisitsForPatient(patientId: string): Promise<Visit[]> {
  const { data, error } = await supabase
    .from("visits")
    .select("*")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data;
}

export async function addVisit(visit: Omit<Visit, "id" | "created_at">): Promise<Visit | null> {
  const { data, error } = await supabase
    .from("visits")
    .insert(visit)
    .select()
    .single();
  if (error || !data) return null;
  return data;
}
