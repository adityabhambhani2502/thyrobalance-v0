"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface Assessment {
  id: string;
  patientName: string;
  tsh: number;
  currentDose: number;
  recommendedDose: string;
  status: "elevated" | "low" | "normal";
  timestamp: string;
  weight: number;
  age: number;
  etiology: string;
  prescribedDose: number | null;
}

interface HistoryContextType {
  assessments: Assessment[];
  addAssessment: (assessment: Omit<Assessment, "id" | "timestamp">) => void;
  getPatientHistory: (patientName: string) => Assessment[];
}

const HistoryContext = createContext<HistoryContextType>({
  assessments: [],
  addAssessment: () => {},
  getPatientHistory: () => [],
});

export function useHistory() {
  return useContext(HistoryContext);
}

export function HistoryProvider({ children }: { children: ReactNode }) {
  const [assessments, setAssessments] = useState<Assessment[]>(() => {
    if (typeof window === "undefined") return [];
    const stored = localStorage.getItem("thyrobalance_history");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem("thyrobalance_history", JSON.stringify(assessments));
  }, [assessments]);

  const addAssessment = (assessment: Omit<Assessment, "id" | "timestamp">) => {
    const newAssessment: Assessment = {
      ...assessment,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    setAssessments((prev) => [newAssessment, ...prev]);
  };

  const getPatientHistory = (patientName: string) => {
    return assessments.filter(
      (a) => a.patientName.toLowerCase() === patientName.toLowerCase()
    );
  };

  return (
    <HistoryContext.Provider value={{ assessments, addAssessment, getPatientHistory }}>
      {children}
    </HistoryContext.Provider>
  );
}
