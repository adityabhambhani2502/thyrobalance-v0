"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getAllPatients, Patient } from "@/lib/storage";

function formatEtiology(etiology: string | null): string {
  if (!etiology) return "—";
  const map: Record<string, string> = {
    hashimoto: "Hashimoto's / autoimmune",
    post_thyroidectomy: "Post-thyroidectomy",
    post_rai: "Post-radioactive iodine",
    other: "Other / unknown",
  };
  return map[etiology] || etiology;
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllPatients().then((data) => {
      setPatients(data);
      setLoading(false);
    });
  }, []);

  return (
    <ProtectedRoute>
      <div className="flex flex-1 flex-col min-h-0">
        <div className="flex flex-1 justify-center px-4 py-8">
          <div className="w-full max-w-[720px]">
            {/* Patients Card */}
            <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)]">
              <h2 className="mb-5 border-b-2 border-border pb-2 text-[1.05rem] font-semibold text-text-primary">
                Patients
              </h2>

              {loading ? (
                <div className="py-8 text-center text-[0.9rem] text-text-muted">
                  Loading patients...
                </div>
              ) : patients.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="text-[0.95rem] text-text-secondary mb-2">
                    No patients yet
                  </div>
                  <div className="text-[0.85rem] text-text-muted">
                    Add your first patient from the Calculator page.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {patients.map((patient) => (
                    <Link
                      key={patient.id}
                      href={`/patients/${patient.id}`}
                      className="block rounded-lg border border-border bg-[rgba(26,10,46,0.5)] p-4 transition-all hover:border-accent hover:bg-[rgba(139,92,246,0.04)]"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="text-[1.1rem] font-bold text-accent-light">
                          {patient.name}
                        </div>
                        <div className="text-[0.8rem] text-accent-light border border-accent rounded-lg px-3 py-1 transition-colors hover:bg-accent hover:text-white">
                          View History
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-[0.85rem] text-text-secondary">
                        <span>Age: {patient.age ?? "—"}</span>
                        <span className="text-text-muted">•</span>
                        <span>{formatEtiology(patient.etiology)}</span>
                        {patient.email && (
                          <>
                            <span className="text-text-muted">•</span>
                            <span>{patient.email}</span>
                          </>
                        )}
                        {patient.phone && (
                          <>
                            <span className="text-text-muted">•</span>
                            <span>{patient.phone}</span>
                          </>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
