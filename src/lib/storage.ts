"use client";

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

const PATIENTS_KEY = "thyrobalance_patients";
const VISITS_KEY = "thyrobalance_visits";

function getFromStorage<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function saveToStorage<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

export function getAllPatients(): Patient[] {
  return getFromStorage<Patient>(PATIENTS_KEY).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export function getPatient(id: string): Patient | null {
  const patients = getFromStorage<Patient>(PATIENTS_KEY);
  return patients.find((p) => p.id === id) || null;
}

export function addPatient(
  name: string,
  age: number | null,
  etiology: string | null,
  email: string = "",
  phone: string = ""
): Patient {
  const patients = getFromStorage<Patient>(PATIENTS_KEY);
  const newPatient: Patient = {
    id: "pat_" + Date.now(),
    name,
    age,
    email,
    phone,
    etiology,
    created_at: new Date().toISOString(),
  };
  patients.push(newPatient);
  saveToStorage(PATIENTS_KEY, patients);
  return newPatient;
}

export function getVisitsForPatient(patientId: string): Visit[] {
  return getFromStorage<Visit>(VISITS_KEY)
    .filter((v) => v.patient_id === patientId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export function addVisit(visit: Omit<Visit, "id" | "created_at">): Visit {
  const visits = getFromStorage<Visit>(VISITS_KEY);
  const newVisit: Visit = {
    ...visit,
    id: "vis_" + Date.now(),
    created_at: new Date().toISOString(),
  };
  visits.push(newVisit);
  saveToStorage(VISITS_KEY, visits);
  return newVisit;
}
