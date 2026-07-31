"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getPatient, getVisitsForPatient, Patient, Visit } from "@/lib/storage";
import { sendReminderEmail, sendReminderSMS } from "@/lib/sendReminder";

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

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatFullDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTodayDate(): string {
  return new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusLabel(status: string | null): string {
  if (status === "elevated") return "Elevated";
  if (status === "low") return "Low";
  return "Normal";
}

function getStatusBadge(status: string | null) {
  if (status === "elevated") {
    return (
      <span className="inline-block rounded-full bg-[rgba(239,68,68,0.15)] text-[#fca5a5] px-2.5 py-0.5 text-[0.75rem] font-semibold">
        Elevated
      </span>
    );
  }
  if (status === "low") {
    return (
      <span className="inline-block rounded-full bg-[rgba(245,158,11,0.15)] text-[#fcd34d] px-2.5 py-0.5 text-[0.75rem] font-semibold">
        Low
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full bg-[rgba(34,197,94,0.15)] text-[#86efac] px-2.5 py-0.5 text-[0.75rem] font-semibold">
      Normal
    </span>
  );
}

export default function PatientDetailPage() {
  const params = useParams();
  const patientId = params.id as string;

  const [patient, setPatient] = useState<Patient | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleExportPDF = () => {
    if (!patient || visits.length === 0) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const rowsHtml = visits
      .map((v) => {
        const flags: string[] = [];
        if (v.is_pregnant) flags.push("Pregnant");
        if (v.adherence_issue) flags.push("Adherence Issue");
        if (v.weight_gain) flags.push("Weight Gain");

        return `
        <tr>
          <td>${formatDateTime(v.created_at)}</td>
          <td>${v.tsh ?? "—"} mIU/L</td>
          <td>${v.ft4 ?? "—"} ng/dL</td>
          <td>${getStatusLabel(v.status)}</td>
          <td>${v.recommended_dose ?? "—"} mcg/day</td>
          <td>${v.recheck_date ? formatFullDate(v.recheck_date) : "—"}</td>
          <td>${flags.length > 0 ? flags.join(", ") : (v.notes || "—")}</td>
        </tr>`;
      })
      .join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Patient History - ${patient.name}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #000;
            background: #fff;
            margin: 0;
            padding: 40px;
            line-height: 1.5;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #000;
          }
          .header h1 {
            font-size: 24px;
            margin: 0 0 8px 0;
          }
          .header p {
            margin: 4px 0;
            font-size: 14px;
            color: #444;
          }
          .patient-info {
            margin-bottom: 30px;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            font-size: 14px;
          }
          .patient-info span {
            color: #666;
          }
          .patient-info strong {
            color: #000;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
          }
          th, td {
            border: 1px solid #ccc;
            padding: 10px 12px;
            text-align: left;
          }
          th {
            background: #f5f5f5;
            font-weight: 600;
            font-size: 12px;
            text-transform: uppercase;
            color: #333;
          }
          td {
            vertical-align: top;
          }
          tr:nth-child(even) {
            background: #fafafa;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ccc;
            font-size: 12px;
            color: #888;
            text-align: center;
          }
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Patient Visit History</h1>
          <p><strong>${patient.name}</strong></p>
          <p>Exported on ${formatTodayDate()}</p>
        </div>
        <div class="patient-info">
          <div><span>Name:</span> <strong>${patient.name}</strong></div>
          <div><span>Age:</span> <strong>${patient.age ?? "—"}</strong></div>
          <div><span>Etiology:</span> <strong>${formatEtiology(patient.etiology)}</strong></div>
          <div><span>Total Visits:</span> <strong>${visits.length}</strong></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>TSH</th>
              <th>FT4</th>
              <th>Status</th>
              <th>Recommended Dose</th>
              <th>Recheck Date</th>
              <th>Notes / Flags</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        <div class="footer">
          ThyroBalance — Clinical Decision Support Tool
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();

    // Wait for content to render then print
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
      }, 300);
    };
  };

  useEffect(() => {
    const fetchData = async () => {
      const patientData = await getPatient(patientId);

      if (!patientData) {
        setError("Failed to load patient details.");
        setLoading(false);
        return;
      }

      setPatient(patientData);
      const visitsData = await getVisitsForPatient(patientId);
      setVisits(visitsData);
      setLoading(false);
    };

    if (patientId) {
      fetchData();
    }
  }, [patientId]);

  return (
    <ProtectedRoute>
      <div className="flex flex-1 flex-col min-h-0">
        <div className="flex flex-1 justify-center px-4 py-8">
          <div className="w-full max-w-[720px]">
            {/* Back Link */}
            <Link
              href="/patients"
              className="mb-4 inline-flex items-center gap-1 text-[0.9rem] text-text-muted transition-colors hover:text-accent-light"
            >
              ← Back to Patients
            </Link>

            {/* Error Message */}
            {error && (
              <div className="mb-4 rounded-lg bg-[rgba(239,68,68,0.15)] border border-[#ef4444] px-5 py-3 text-center text-[0.9rem] font-medium text-[#fca5a5]">
                ✗ {error}
              </div>
            )}

            {loading ? (
              <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)]">
                <div className="py-8 text-center text-[0.9rem] text-text-muted">
                  Loading patient details...
                </div>
              </div>
            ) : patient ? (
              <>
                {/* Patient Info Card */}
                <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)] mb-5">
                  <h2 className="mb-5 border-b-2 border-border pb-2 text-[1.05rem] font-semibold text-text-primary">
                    Patient Details
                  </h2>

                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Name</span>
                      <span className="text-[0.95rem] font-semibold text-accent-light">
                        {patient.name}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Age</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {patient.age ?? "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Email</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {patient.email || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Phone</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {patient.phone || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Etiology</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {formatEtiology(patient.etiology)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[0.9rem] text-text-muted">Patient since</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {formatDate(patient.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visits Card */}
                <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)]">
                  <div className="flex items-center justify-between mb-5 border-b-2 border-border pb-2">
                    <h2 className="text-[1.05rem] font-semibold text-text-primary">
                      Visit History ({visits.length})
                    </h2>
                    {visits.length > 0 && (
                      <button
                        onClick={handleExportPDF}
                        className="rounded-lg border border-border bg-transparent px-4 py-1.5 text-[0.8rem] font-medium text-text-secondary transition-all hover:border-accent hover:text-text-primary hover:bg-[rgba(139,92,246,0.04)]"
                      >
                        Export Full History (PDF)
                      </button>
                    )}
                  </div>

                  {visits.length === 0 ? (
                    <div className="py-8 text-center">
                      <div className="text-[0.95rem] text-text-secondary mb-2">
                        No visits recorded yet
                      </div>
                      <div className="text-[0.85rem] text-text-muted">
                        Save a visit from the Calculator page to see it here.
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {visits.map((visit) => (
                        <div
                          key={visit.id}
                          className="rounded-lg border border-border bg-[rgba(26,10,46,0.5)] p-4"
                        >
                          {/* Visit Header */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-[0.85rem] text-text-muted">
                              {formatDateTime(visit.created_at)}
                            </div>
                            {getStatusBadge(visit.status)}
                          </div>

                          {/* Visit Details Grid */}
                          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[0.9rem]">
                            <div className="flex justify-between">
                              <span className="text-text-muted">TSH</span>
                              <span className="font-medium text-text-primary">
                                {visit.tsh ?? "—"} mIU/L
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-text-muted">FT4</span>
                              <span className="font-medium text-text-primary">
                                {visit.ft4 ?? "—"} ng/dL
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-text-muted">Current Dose</span>
                              <span className="font-medium text-text-primary">
                                {visit.current_dose ?? "—"} mcg/day
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-text-muted">Recommended</span>
                              <span className="font-bold text-accent-light">
                                {visit.recommended_dose ?? "—"} mcg/day
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-text-muted">Recheck By</span>
                              <span className="font-medium text-text-primary">
                                {visit.recheck_date ? formatDate(visit.recheck_date) : "—"}
                              </span>
                            </div>
                          </div>

                          {/* Flags */}
                          {(visit.is_pregnant || visit.adherence_issue || visit.weight_gain) && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {visit.is_pregnant && (
                                <span className="inline-block rounded-full bg-[rgba(139,92,246,0.15)] text-[#a78bfa] px-2.5 py-0.5 text-[0.7rem] font-medium">
                                  Pregnant
                                </span>
                              )}
                              {visit.adherence_issue && (
                                <span className="inline-block rounded-full bg-[rgba(245,158,11,0.15)] text-[#fcd34d] px-2.5 py-0.5 text-[0.7rem] font-medium">
                                  Adherence Issue
                                </span>
                              )}
                              {visit.weight_gain && (
                                <span className="inline-block rounded-full bg-[rgba(239,68,68,0.15)] text-[#fca5a5] px-2.5 py-0.5 text-[0.7rem] font-medium">
                                  Weight Gain
                                </span>
                              )}
                            </div>
                          )}

                          {/* Notes */}
                          {visit.notes && (
                            <div className="mt-3 pt-3 border-t border-dotted border-border">
                              <div className="text-[0.75rem] font-semibold uppercase tracking-wide text-text-muted mb-1">
                                Notes
                              </div>
                              <div className="text-[0.85rem] text-text-secondary leading-relaxed">
                                {visit.notes}
                              </div>
                            </div>
                          )}

                          {/* Send Reminder */}
                          {visit.recheck_date && (patient.email || patient.phone) && (
                            <div className="mt-3 pt-3 border-t border-dotted border-border flex gap-2">
                              {patient.email && (
                                <button
                                  onClick={() => sendReminderEmail(patient.email, patient.name, formatFullDate(visit.recheck_date!))}
                                  className="rounded-lg border border-[#22c55e] bg-[rgba(34,197,94,0.08)] px-3 py-1.5 text-[0.75rem] font-medium text-[#4ade80] transition-all hover:bg-[rgba(34,197,94,0.15)]"
                                >
                                  Email Reminder
                                </button>
                              )}
                              {patient.phone && (
                                <button
                                  onClick={() => sendReminderSMS(patient.phone, patient.name, formatFullDate(visit.recheck_date!))}
                                  className="rounded-lg border border-[#22c55e] bg-[rgba(34,197,94,0.08)] px-3 py-1.5 text-[0.75rem] font-medium text-[#4ade80] transition-all hover:bg-[rgba(34,197,94,0.15)]"
                                >
                                  SMS Reminder
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)]">
                <div className="py-8 text-center text-[0.9rem] text-text-muted">
                  Patient not found.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
