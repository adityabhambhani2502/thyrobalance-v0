"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/lib/AuthContext";
import { useHistory } from "@/lib/HistoryContext";
import { getAllPatients, addPatient, addVisit } from "@/lib/storage";
import { sendReminderBoth, sendReminderEmail, sendReminderSMS } from "@/lib/sendReminder";
import {
  calculateDose,
  DoseInput,
  DoseResult,
  TshStatus,
} from "@/lib/calculateDose";

function getRecheckDate(weeks: number): string {
  const date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getFullDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const inputClass =
  "w-full rounded-lg border-[1.5px] border-border bg-input-bg px-3 py-2.5 text-[0.95rem] text-text-primary placeholder:text-text-dim transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]";

const labelClass = "mb-1 block text-[0.85rem] font-medium text-text-secondary";

const unitClass = "mt-0.5 text-[0.75rem] text-text-muted";

export default function CalculatorPage() {
  const { user } = useAuth();
  const { addAssessment } = useHistory();
  const [result, setResult] = useState<DoseResult | null>(null);

  // Form state
  const [patientName, setPatientName] = useState("");
  const [currentDose, setCurrentDose] = useState("100");
  const [tsh, setTsh] = useState("4.5");
  const [ft4, setFt4] = useState("");
  const [weight, setWeight] = useState("72");
  const [height, setHeight] = useState("170");
  const [age, setAge] = useState("45");
  const [targetLow, setTargetLow] = useState("0.5");
  const [targetHigh, setTargetHigh] = useState("2.5");
  const [etiology, setEtiology] = useState<DoseInput["etiology"]>("hashimoto");
  const [weightGain, setWeightGain] = useState(false);
  const [isPregnant, setIsPregnant] = useState(false);
  const [adherenceIssue, setAdherenceIssue] = useState(false);

  // Action state
  const [accepted, setAccepted] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [customDose, setCustomDose] = useState<string>("");
  const [showPrescription, setShowPrescription] = useState(false);

  // Patient selector state
  const [patients, setPatients] = useState<{ id: string; name: string; age: number | null; email: string; phone: string; etiology: string | null }[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [showNewPatientForm, setShowNewPatientForm] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientAge, setNewPatientAge] = useState("");
  const [newPatientEmail, setNewPatientEmail] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [newPatientEtiology, setNewPatientEtiology] = useState("hashimoto");
  const [patientsLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Visit save state
  const [savingVisit, setSavingVisit] = useState(false);
  const [visitSaved, setVisitSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Load patients from Supabase on mount
  useEffect(() => {
    getAllPatients().then(setPatients);
  }, []);

  // Filter patients based on search input
  const filteredPatients = useMemo(() => {
    if (!patientSearch.trim()) return patients;
    const query = patientSearch.toLowerCase();
    return patients.filter((p) => p.name.toLowerCase().includes(query));
  }, [patients, patientSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Add new patient to Supabase
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPatientName.trim()) return;

    const data = await addPatient(
      newPatientName.trim(),
      newPatientAge ? parseInt(newPatientAge) : null,
      newPatientEtiology,
      newPatientEmail.trim(),
      newPatientPhone.trim()
    );

    if (!data) {
      setSaveMessage({ type: "error", text: "Failed to add patient." });
      setTimeout(() => setSaveMessage(null), 4000);
      return;
    }

    // Add to local state and select the new patient
    setPatients((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
    setSelectedPatientId(data.id);
    setPatientName(data.name);
    setAge(data.age?.toString() || "45");
    setEtiology((data.etiology as DoseInput["etiology"]) || "hashimoto");

    // Reset new patient form
    setShowNewPatientForm(false);
    setNewPatientName("");
    setNewPatientAge("");
    setNewPatientEmail("");
    setNewPatientPhone("");
    setNewPatientEtiology("hashimoto");
    setPatientSearch("");
    setShowDropdown(false);

    setSaveMessage({ type: "success", text: `Patient "${data.name}" added successfully.` });
    setTimeout(() => setSaveMessage(null), 4000);
  };

  // Handle patient selection
  // Save visit to Supabase
  const handleSaveVisit = async () => {
    if (!selectedPatientId || !result) return;

    setSavingVisit(true);
    setSaveMessage(null);

    const notes = [
      result.changeReason,
      result.weightNote,
      result.adherenceNote,
      result.ft4Note,
    ]
      .filter(Boolean)
      .join(" ");

    const recheckDate = new Date();
    recheckDate.setDate(recheckDate.getDate() + result.recheckWeeks * 7);

    try {
      const saved = await addVisit({
        patient_id: selectedPatientId,
        tsh: parseFloat(tsh),
        ft4: ft4 !== "" ? parseFloat(ft4) : null,
        current_dose: parseFloat(currentDose),
        recommended_dose: typeof prescribedDose === "string" ? parseFloat(prescribedDose) : prescribedDose,
        status: result.status,
        recheck_date: recheckDate.toISOString().split("T")[0],
        is_pregnant: isPregnant,
        adherence_issue: adherenceIssue,
        weight_gain: weightGain,
        notes: notes || null,
      });

      if (!saved) throw new Error("Failed to save");

      setVisitSaved(true);
      setSaveMessage({ type: "success", text: `Visit saved for ${patientName}.` });
    } catch {
      setSaveMessage({ type: "error", text: "Failed to save visit. Please try again." });
    }

    setSavingVisit(false);
    setTimeout(() => setSaveMessage(null), 5000);
  };

  const handleReset = () => {
    setResult(null);
    setAccepted(false);
    setRejected(false);
    setCustomDose("");
    setShowPrescription(false);
    setPatientName("");
    setSelectedPatientId("");
    setShowNewPatientForm(false);
    setNewPatientName("");
    setNewPatientAge("");
    setNewPatientEmail("");
    setNewPatientPhone("");
    setNewPatientEtiology("hashimoto");
    setPatientSearch("");
    setShowDropdown(false);
    setTsh("4.5");
    setCurrentDose("100");
    setFt4("");
    setWeight("72");
    setHeight("170");
    setAge("45");
    setTargetLow("0.5");
    setTargetHigh("2.5");
    setEtiology("hashimoto");
    setWeightGain(false);
    setIsPregnant(false);
    setAdherenceIssue(false);
    setSaveMessage(null);
  };

  const handleAccept = () => {
    setAccepted(true);
    setRejected(false);
  };

  const handleReject = () => {
    setRejected(true);
    setAccepted(false);
  };

  const handleGeneratePrescription = () => {
    setShowPrescription(true);

    // Update the latest assessment with prescribed dose
    addAssessment({
      patientName: patientName.trim() || "Unknown Patient",
      tsh: parseFloat(tsh) || 0,
      currentDose: parseFloat(currentDose) || 0,
      recommendedDose: prescribedDose + " mcg/day",
      status: result?.status || "normal",
      weight: parseFloat(weight) || 0,
      age: parseFloat(age) || 0,
      etiology,
      prescribedDose: typeof prescribedDose === "number" ? prescribedDose : null,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const bmi = useMemo(() => {
    const w = weight !== "" ? parseFloat(weight) : 0;
    const h = height !== "" ? parseFloat(height) : 0;
    if (w > 0 && h > 0) {
      const heightM = h / 100;
      return (w / (heightM * heightM)).toFixed(1);
    }
    return null;
  }, [weight, height]);

  const bmiCategory = useMemo(() => {
    if (!bmi) return "";
    const val = parseFloat(bmi);
    if (val < 18.5) return "Underweight";
    if (val < 25) return "Normal";
    if (val < 30) return "Overweight";
    return "Obese";
  }, [bmi]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccepted(false);
    setRejected(false);
    setCustomDose("");
    setShowPrescription(false);

    // Reset visit saved state
    setVisitSaved(false);

    // Parse values
    const parsedTsh = tsh !== "" ? parseFloat(tsh) : 0;
    const parsedDose = currentDose !== "" ? parseFloat(currentDose) : 0;
    const parsedWeight = weight !== "" ? parseFloat(weight) : 0;
    const parsedHeight = height !== "" ? parseFloat(height) : 0;
    const parsedAge = age !== "" ? parseInt(age) : 0;
    const parsedTargetLow = targetLow !== "" ? parseFloat(targetLow) : 0;
    const parsedTargetHigh = targetHigh !== "" ? parseFloat(targetHigh) : 0;

    // Validate required fields (all except ft4)
    if (!patientName.trim()) {
      alert("Please enter the patient name.");
      return;
    }
    if (!parsedHeight || parsedHeight <= 0) {
      alert("Please enter the patient height.");
      return;
    }
    if (!parsedWeight || parsedWeight <= 0) {
      alert("Please enter the patient weight.");
      return;
    }
    if (!parsedTsh || parsedTsh <= 0) {
      alert("Please enter the current TSH value.");
      return;
    }
    if (!parsedDose || parsedDose <= 0) {
      alert("Please enter the current levothyroxine dose.");
      return;
    }
    if (parsedTargetLow >= parsedTargetHigh) {
      alert("Target TSH low must be less than target TSH high.");
      return;
    }

    // Auto-create patient if name doesn't match an existing patient
    if (!selectedPatientId) {
      const trimmedName = patientName.trim();
      const existingPatient = patients.find(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
      );

      if (existingPatient) {
        setSelectedPatientId(existingPatient.id);
      } else {
        const newPatient = await addPatient(trimmedName, parsedAge || null, etiology);

        if (newPatient) {
          setPatients((prev) => [...prev, newPatient].sort((a, b) => a.name.localeCompare(b.name)));
          setSelectedPatientId(newPatient.id);
          setSaveMessage({ type: "success", text: `New patient "${trimmedName}" added to repository.` });
          setTimeout(() => setSaveMessage(null), 4000);
        }
      }
    }

    const input: DoseInput = {
      currentDose: parsedDose,
      tsh: parsedTsh,
      ft4: ft4 !== "" ? parseFloat(ft4) : null,
      weight: parsedWeight,
      age: parsedAge,
      targetLow: parsedTargetLow,
      targetHigh: parsedTargetHigh,
      etiology,
      isPregnant,
      weightGain,
      adherenceIssue,
    };

    const r = calculateDose(input);
    setResult(r);

    // Save to history
    addAssessment({
      patientName: patientName.trim() || "Unknown Patient",
      tsh: parsedTsh,
      currentDose: parsedDose,
      recommendedDose: r.doseDisplay,
      status: r.status,
      weight: parsedWeight,
      age: parsedAge,
      etiology,
      prescribedDose: null,
    });
  };

  const prescribedDose = rejected && customDose ? parseInt(customDose) : result?.primaryDose ?? currentDose;

  const statusBadge: Record<TshStatus, { label: string; className: string }> = {
    elevated: {
      label: "Elevated",
      className: "bg-[rgba(239,68,68,0.15)] text-[#fca5a5]",
    },
    low: {
      label: "Low",
      className: "bg-[rgba(245,158,11,0.15)] text-[#fcd34d]",
    },
    normal: {
      label: "Normal",
      className: "bg-[rgba(34,197,94,0.15)] text-[#86efac]",
    },
  };

  const resultCardBorder: Record<TshStatus, string> = {
    elevated: "border-l-[#f59e0b] bg-[rgba(245,158,11,0.06)]",
    low: "border-l-[#ef4444] bg-[rgba(239,68,68,0.06)]",
    normal: "border-l-[#22c55e] bg-[rgba(34,197,94,0.06)]",
  };

  const prescriberName = user?.email?.split("@")[0] || "Dr. Demo";
  const formattedPrescriber = prescriberName.charAt(0).toUpperCase() + prescriberName.slice(1);

  return (
    <ProtectedRoute>
      <div className="flex flex-1 flex-col min-h-0">
        <div className="flex flex-1 justify-center px-4 py-8">
          <div className="w-full max-w-[720px]">
            {/* Toast/Notification */}
            {saveMessage && (
              <div
                className={`mb-4 rounded-lg px-5 py-3 text-center text-[0.9rem] font-medium animate-slide-up ${
                  saveMessage.type === "success"
                    ? "bg-[rgba(34,197,94,0.15)] border border-[#22c55e] text-[#4ade80]"
                    : "bg-[rgba(239,68,68,0.15)] border border-[#ef4444] text-[#fca5a5]"
                }`}
              >
                {saveMessage.type === "success" ? "✓ " : "✗ "}{saveMessage.text}
              </div>
            )}

            {/* Patient Selector */}
            <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)] mb-5 print-hide">
              <h2 className="mb-5 border-b-2 border-border pb-2 text-[1.05rem] font-semibold text-text-primary">
                Select Patient
              </h2>

              {patientsLoading ? (
                <div className="text-[0.9rem] text-text-muted">Loading patients...</div>
              ) : (
                <>
                  <div className="mb-4 relative" ref={dropdownRef}>
                    <input
                      type="text"
                      value={showDropdown ? patientSearch : (patients.find((p) => p.id === selectedPatientId)?.name || "")}
                      onChange={(e) => {
                        setPatientSearch(e.target.value);
                        setShowDropdown(true);
                        if (selectedPatientId) {
                          setSelectedPatientId("");
                        }
                      }}
                      onFocus={() => {
                        setPatientSearch("");
                        setShowDropdown(true);
                      }}
                      placeholder="Search patients..."
                      className={inputClass}
                    />
                    {showDropdown && (
                      <div className="absolute z-50 mt-1 w-full max-h-[220px] overflow-y-auto rounded-lg border border-border bg-input-bg shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
                        {filteredPatients.length === 0 ? (
                          <div className="px-4 py-3 text-[0.85rem] text-text-muted">
                            No patients found
                          </div>
                        ) : (
                          filteredPatients.map((patient) => (
                            <button
                              key={patient.id}
                              type="button"
                              onClick={() => {
                                setSelectedPatientId(patient.id);
                                setPatientSearch("");
                                setShowDropdown(false);
                                setPatientName(patient.name);
                                setAge(patient.age?.toString() || "45");
                                setEtiology((patient.etiology as DoseInput["etiology"]) || "hashimoto");
                              }}
                              className="w-full text-left px-4 py-2.5 text-[0.9rem] text-text-primary hover:bg-[rgba(139,92,246,0.12)] transition-colors border-b border-border last:border-b-0"
                            >
                              {patient.name}
                            </button>
                          ))
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setShowDropdown(false);
                            setShowNewPatientForm(true);
                          }}
                          className="w-full text-left px-4 py-2.5 text-[0.9rem] font-medium text-accent-light hover:bg-[rgba(139,92,246,0.12)] transition-colors"
                        >
                          + Add new patient
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline New Patient Form */}
                  {showNewPatientForm && (
                    <div className="rounded-lg border border-border bg-[rgba(26,10,46,0.5)] p-4 animate-slide-up">
                      <h3 className="mb-3 text-[0.95rem] font-semibold text-accent-light">
                        New Patient
                      </h3>
                      <form onSubmit={handleAddPatient}>
                        <div className="grid grid-cols-3 gap-3 mb-3">
                          <div className="col-span-2">
                            <label className={labelClass}>Name</label>
                            <input
                              type="text"
                              value={newPatientName}
                              onChange={(e) => setNewPatientName(e.target.value)}
                              required
                              placeholder="Patient name"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Age</label>
                            <input
                              type="number"
                              min="0"
                              max="120"
                              value={newPatientAge}
                              onChange={(e) => setNewPatientAge(e.target.value)}
                              placeholder="Age"
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div className="mb-3">
                          <label className={labelClass}>Etiology</label>
                          <select
                            value={newPatientEtiology}
                            onChange={(e) => setNewPatientEtiology(e.target.value)}
                            className={inputClass + " cursor-pointer appearance-auto"}
                          >
                            <option value="hashimoto">Hashimoto&apos;s / autoimmune</option>
                            <option value="post_thyroidectomy">Post-thyroidectomy</option>
                            <option value="post_rai">Post-radioactive iodine</option>
                            <option value="other">Other / unknown</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <label className={labelClass}>Email</label>
                            <input
                              type="email"
                              value={newPatientEmail}
                              onChange={(e) => setNewPatientEmail(e.target.value)}
                              placeholder="patient@email.com"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Phone</label>
                            <input
                              type="tel"
                              value={newPatientPhone}
                              onChange={(e) => setNewPatientPhone(e.target.value)}
                              placeholder="(555) 000-0000"
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button
                            type="submit"
                            className="rounded-lg bg-accent px-4 py-2 text-[0.85rem] font-medium text-white transition-colors hover:bg-accent-hover"
                          >
                            Add Patient
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewPatientForm(false);
                              setNewPatientName("");
                              setNewPatientAge("");
                              setNewPatientEmail("");
                              setNewPatientPhone("");
                              setNewPatientEtiology("hashimoto");
                              setPatientSearch("");
                            }}
                            className="rounded-lg border border-border bg-transparent px-4 py-2 text-[0.85rem] text-text-muted transition-all hover:border-accent hover:text-text-secondary"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Patient Parameters Card */}
            <div className="rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)] mb-5 print-hide">
              <h2 className="mb-5 border-b-2 border-border pb-2 text-[1.05rem] font-semibold text-text-primary">
                Patient Parameters
              </h2>

              <form onSubmit={handleSubmit}>
                {/* Patient Name */}
                <div className="mb-4">
                  <label htmlFor="patientName" className={labelClass}>
                    Patient Name
                  </label>
                  <input
                    id="patientName"
                    type="text"
                    placeholder="e.g. John Doe"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                {/* Current TSH + Current Dose */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label htmlFor="tsh" className={labelClass}>
                      Current TSH
                    </label>
                    <input
                      id="tsh"
                      type="number"
                      step="0.01"
                      min="0"
                      value={tsh}
                      onChange={(e) => setTsh(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>mIU/L</div>
                  </div>
                  <div>
                    <label htmlFor="currentDose" className={labelClass}>
                      Current Levothyroxine Dose
                    </label>
                    <input
                      id="currentDose"
                      type="number"
                      step="2.5"
                      min="0"
                      value={currentDose}
                      onChange={(e) => setCurrentDose(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>mcg / day</div>
                  </div>
                </div>

                {/* Free T4 */}
                <div className="mb-4">
                  <label htmlFor="ft4" className={labelClass}>
                    Free T4 (ng/dL) — optional
                  </label>
                  <input
                    id="ft4"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 1.2"
                    value={ft4}
                    onChange={(e) => setFt4(e.target.value)}
                    className={inputClass}
                  />
                  <div className={unitClass}>
                    Normal range typically 0.8–1.8 ng/dL (check your lab&apos;s reference range)
                  </div>
                </div>

                {/* Weight + Height */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label htmlFor="weight" className={labelClass}>
                      Body Weight
                    </label>
                    <input
                      id="weight"
                      type="number"
                      step="0.1"
                      min="0"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>kg</div>
                  </div>
                  <div>
                    <label htmlFor="height" className={labelClass}>
                      Height
                    </label>
                    <input
                      id="height"
                      type="number"
                      step="0.1"
                      min="0"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>cm</div>
                  </div>
                </div>

                {/* Etiology */}
                <div className="mb-4">
                  <label htmlFor="etiology" className={labelClass}>
                    Etiology
                  </label>
                  <select
                    id="etiology"
                    value={etiology}
                    onChange={(e) => setEtiology(e.target.value as DoseInput["etiology"])}
                    className={inputClass + " cursor-pointer appearance-auto"}
                  >
                    <option value="hashimoto">Hashimoto&apos;s / autoimmune</option>
                    <option value="post_thyroidectomy">Post-thyroidectomy</option>
                    <option value="post_rai">Post-radioactive iodine</option>
                    <option value="other">Other / unknown</option>
                  </select>
                </div>

                {/* BMI Display */}
                {bmi && (
                  <div className="mb-4 rounded-xl border border-[#2e1065] bg-[rgba(46,16,101,0.5)] px-4 py-3 text-[0.9rem]">
                    <strong>BMI:</strong> {bmi}{" "}
                    <span className={bmiCategory === "Normal" ? "text-[#4ade80]" : bmiCategory === "Underweight" || bmiCategory === "Overweight" ? "text-[#fcd34d]" : "text-error"}>
                      {bmiCategory}
                    </span>
                  </div>
                )}

                {/* Target TSH */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label htmlFor="targetLow" className={labelClass}>
                      Target TSH Low
                    </label>
                    <input
                      id="targetLow"
                      type="number"
                      step="0.1"
                      min="0"
                      value={targetLow}
                      onChange={(e) => setTargetLow(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>mIU/L</div>
                  </div>
                  <div>
                    <label htmlFor="targetHigh" className={labelClass}>
                      Target TSH High
                    </label>
                    <input
                      id="targetHigh"
                      type="number"
                      step="0.1"
                      min="0"
                      value={targetHigh}
                      onChange={(e) => setTargetHigh(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>mIU/L</div>
                  </div>
                </div>

                {/* Checkboxes */}
                <div className="mb-3 flex items-center gap-2.5 py-2">
                  <input
                    id="weightGain"
                    type="checkbox"
                    checked={weightGain}
                    onChange={(e) => setWeightGain(e.target.checked)}
                    className="h-[18px] w-[18px] accent-accent"
                  />
                  <label htmlFor="weightGain" className="cursor-pointer text-[0.9rem] text-text-secondary">
                    Significant weight gain (~5 kg or more) since last assessment
                  </label>
                </div>

                <div className="mb-3 flex items-center gap-2.5 py-2">
                  <input
                    id="adherenceIssue"
                    type="checkbox"
                    checked={adherenceIssue}
                    onChange={(e) => setAdherenceIssue(e.target.checked)}
                    className="h-[18px] w-[18px] accent-accent"
                  />
                  <label htmlFor="adherenceIssue" className="cursor-pointer text-[0.9rem] text-text-secondary">
                    Possible adherence/absorption issue (missed doses, or taken with calcium/iron/coffee within 1 hour, or with food)
                  </label>
                </div>

                {/* Age + Pregnant */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label htmlFor="age" className={labelClass}>
                      Patient Age
                    </label>
                    <input
                      id="age"
                      type="number"
                      min="0"
                      max="120"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      required
                      className={inputClass}
                    />
                    <div className={unitClass}>years</div>
                  </div>
                  <div className="flex items-center pt-7">
                    <input
                      id="isPregnant"
                      type="checkbox"
                      checked={isPregnant}
                      onChange={(e) => setIsPregnant(e.target.checked)}
                      className="h-[18px] w-[18px] accent-accent"
                    />
                    <label htmlFor="isPregnant" className="ml-2 cursor-pointer text-[0.9rem] text-text-secondary">
                      Currently pregnant
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-2 w-full rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#8b5cf6] py-3.5 text-[1.05rem] font-semibold text-white shadow-[0_2px_10px_rgba(139,92,246,0.3)] transition-all hover:shadow-[0_4px_20px_rgba(139,92,246,0.4)] hover:-translate-y-0.5 active:translate-y-0"
                >
                  Calculate Dose Recommendation
                </button>
              </form>
            </div>

            {/* Result Card */}
            {result && !showPrescription && (
              <div
                className={`rounded-xl bg-card p-7 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)] ${resultCardBorder[result.status]} animate-slide-up print-hide`}
              >
                <h2 className="mb-5 border-b-2 border-border pb-2 text-[1.05rem] font-semibold text-text-primary">
                  Recommendation
                </h2>

                <div className="space-y-3">
                  {/* Patient Name */}
                  {patientName && (
                    <div className="border-b border-dashed border-border pb-3">
                      <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                        Patient
                      </div>
                      <div className="text-[1.1rem] font-semibold text-text-primary">
                        {patientName}
                      </div>
                    </div>
                  )}

                  {/* TSH Status */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      TSH Status
                    </div>
                    <div className="text-[1.1rem] font-semibold text-text-primary">
                      {tsh} mIU/L —{" "}
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${statusBadge[result.status].className}`}
                      >
                        {statusBadge[result.status].label}
                      </span>
                    </div>
                  </div>

                  {/* Anchor Dose Range */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Anchor Dose Range
                    </div>
                    <div className="text-[1.1rem] font-semibold text-text-primary">
                      {Math.round(result.anchorLow)}–{Math.round(result.anchorHigh)} mcg/day{" "}
                      <span className="text-[0.85rem] font-normal text-text-muted">
                        ({result.anchorNote} × {weight} kg)
                      </span>
                    </div>
                  </div>

                  {/* Assessment */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Assessment
                    </div>
                    <div className="text-[0.95rem] font-normal leading-relaxed text-text-primary">
                      {result.adherenceNote && (
                        <span className="block mb-2">{result.adherenceNote}</span>
                      )}
                      {result.changeReason}
                      {result.weightNote && (
                        <span className="block mt-1">{result.weightNote}</span>
                      )}
                    </div>
                  </div>

                  {/* Recommended Dose */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Recommended Dose
                    </div>
                    <div className="text-[1.5rem] font-bold text-accent-light">
                      {result.doseDisplay}
                    </div>
                  </div>

                  {/* Dose per kg */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Dose per kg Body Weight
                    </div>
                    <div className="text-[1.1rem] font-semibold text-text-primary">
                      {result.dosePerKg.toFixed(2)} mcg/kg{" "}
                      <span className="text-[0.85rem] font-normal text-text-muted">
                        {result.dosePerKg >= 1.1 && result.dosePerKg <= 1.3 ? (
                          <span className="text-[#4ade80]">
                            ✓ Within anchor range (1.1–1.3 mcg/kg)
                          </span>
                        ) : (
                          <span className="text-error">
                            ✗ Outside anchor range (1.1–1.3 mcg/kg)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="border-b border-dashed border-border pb-3">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Summary
                    </div>
                    <div className="text-[0.95rem] font-normal leading-relaxed text-text-primary">
                      <strong>{result.changeLabel}</strong>
                      {result.weightAdjustment > 0 && (
                        <> + <strong>+25 mcg</strong> (weight gain adjustment).</>
                      )}
                      {result.dosePerKg < 1.1 || result.dosePerKg > 1.3 ? (
                        <>
                          <br />
                          Consider whether the patient&apos;s actual dose should be adjusted
                          toward the anchor range of {Math.round(result.anchorLow)}–
                          {Math.round(result.anchorHigh)} mcg/day.
                        </>
                      ) : null}
                    </div>
                  </div>

                  {/* FT4 cross-check */}
                  {result.ft4Note && (
                    <div className="border-b border-dashed border-border pb-3">
                      <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                        Free T4 Cross-Check
                      </div>
                      <div className="text-[0.95rem] font-normal leading-relaxed text-[#fcd34d]">
                        {result.ft4Note}
                      </div>
                    </div>
                  )}

                  {/* Recheck Date */}
                  <div className="pb-0 border-b-0">
                    <div className="mb-1 text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-text-muted">
                      Recheck TSH By
                    </div>
                    <div className="text-[1.1rem] font-semibold text-text-primary">
                      {getRecheckDate(result.recheckWeeks)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {result && !showPrescription && (
              <div className="mt-4 space-y-3 animate-slide-up print-hide">
                {/* Save Visit Button */}
                <button
                  onClick={handleSaveVisit}
                  disabled={savingVisit || !selectedPatientId || visitSaved}
                  className={`w-full rounded-lg border px-6 py-3 text-[0.95rem] font-semibold transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed ${
                    visitSaved
                      ? "border-[#22c55e] bg-[rgba(34,197,94,0.15)] text-[#4ade80]"
                      : selectedPatientId
                        ? "border-accent bg-[rgba(139,92,246,0.08)] text-accent-light hover:bg-[rgba(139,92,246,0.15)]"
                        : "border-border bg-transparent text-text-muted opacity-60"
                  }`}
                >
                  {savingVisit ? "Saving..." : visitSaved ? "✓ Visit Saved" : "Save Visit"}
                </button>
                {!selectedPatientId && (
                  <div className="text-center text-[0.8rem] text-text-muted">
                    Select a patient above to enable saving.
                  </div>
                )}

                {!accepted && !rejected && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleAccept}
                      className="rounded-lg bg-[#22c55e] px-6 py-3 text-[0.95rem] font-semibold text-white transition-all hover:bg-[#16a34a] hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Accept Recommendation
                    </button>
                    <button
                      onClick={handleReject}
                      className="rounded-lg border border-[#f87171] bg-transparent px-6 py-3 text-[0.95rem] font-semibold text-[#f87171] transition-all hover:bg-[rgba(248,113,113,0.1)] hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Reject &amp; Customize
                    </button>
                  </div>
                )}

                {accepted && (
                  <div className="space-y-3">
                    <div className="rounded-lg bg-[rgba(34,197,94,0.1)] border border-[#22c55e] px-5 py-3 text-center text-[0.9rem] font-medium text-[#4ade80]">
                      ✓ Recommendation accepted. Click below to generate the prescription.
                    </div>
                    <button
                      onClick={handleGeneratePrescription}
                      className="w-full rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#8b5cf6] px-6 py-4 text-[1.05rem] font-semibold text-white shadow-[0_2px_10px_rgba(139,92,246,0.3)] transition-all hover:shadow-[0_4px_20px_rgba(139,92,246,0.4)] hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Generate Prescription
                    </button>
                  </div>
                )}

                {rejected && (
                  <div className="rounded-lg bg-card p-4 border border-border">
                    <label className="mb-2 block text-[0.85rem] font-medium text-text-secondary">
                      Enter custom dose (mcg/day)
                    </label>
                    <div className="flex gap-3">
                      <select
                        value={customDose}
                        onChange={(e) => setCustomDose(e.target.value)}
                        className="flex-1 rounded-lg border-[1.5px] border-border bg-input-bg px-3 py-2.5 text-[0.95rem] text-text-primary focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
                      >
                        <option value="">Select dose...</option>
                        <option value="25">25 mcg</option>
                        <option value="50">50 mcg</option>
                        <option value="75">75 mcg</option>
                        <option value="88">88 mcg</option>
                        <option value="100">100 mcg</option>
                        <option value="112">112 mcg</option>
                        <option value="125">125 mcg</option>
                        <option value="137">137 mcg</option>
                        <option value="150">150 mcg</option>
                        <option value="175">175 mcg</option>
                        <option value="200">200 mcg</option>
                        <option value="300">300 mcg</option>
                      </select>
                      {customDose && (
                        <div className="flex items-center text-[0.9rem] text-[#4ade80] font-medium">
                          Selected: {customDose} mcg/day
                        </div>
                      )}
                    </div>
                    {customDose && (
                      <button
                        onClick={handleGeneratePrescription}
                        className="mt-4 w-full rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#8b5cf6] px-6 py-3 text-[1rem] font-semibold text-white shadow-[0_2px_10px_rgba(139,92,246,0.3)] transition-all hover:shadow-[0_4px_20px_rgba(139,92,246,0.4)] hover:-translate-y-0.5 active:translate-y-0"
                      >
                      Generate Prescription
                      </button>
                    )}
                  </div>
                )}

                <div className="flex justify-center">
                  <button
                    onClick={handleReset}
                    className="rounded-lg border border-border bg-transparent px-6 py-2 text-[0.85rem] text-text-muted transition-all hover:border-accent hover:text-text-secondary hover:bg-[rgba(139,92,246,0.04)]"
                  >
                    Clear &amp; Start Over
                  </button>
                </div>
              </div>
            )}

            {/* Prescription Card */}
            {showPrescription && (
              <div className="animate-slide-up">
                {/* Full Screen Version */}
                <div id="prescription" className="rounded-2xl border-2 border-border bg-card p-8 print-hide">
                  {/* Rx Header with clinic info and logo */}
                  <div className="mb-6 flex items-start justify-between border-b-2 border-border pb-5">
                    {/* Left: Clinic / Doctor Details */}
                    <div className="space-y-0.5">
                      <div className="text-[1.1rem] font-bold text-text-primary">ThyroBalance Clinic</div>
                      <div className="text-[0.8rem] text-text-secondary">123 Health Avenue, Suite 400</div>
                      <div className="text-[0.8rem] text-text-secondary">New York, NY 10016</div>
                      <div className="text-[0.8rem] text-text-secondary">Phone: (555) 123-4567</div>
                      <div className="text-[0.8rem] text-text-secondary">Fax: (555) 123-4568</div>
                      <div className="text-[0.8rem] text-text-secondary">contact@thyrobalanceclinic.com</div>
                    </div>
                    {/* Right: Subtle Logo */}
                    <svg viewBox="0 0 200 200" fill="none" className="w-24 h-24 opacity-80" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="clinicLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#c4b5fd" />
                          <stop offset="100%" stopColor="#7c3aed" />
                        </linearGradient>
                      </defs>
                      <circle cx="100" cy="100" r="95" fill="none" stroke="url(#clinicLogoGrad)" strokeWidth="3" strokeOpacity="0.4" />
                      <circle cx="100" cy="100" r="70" fill="none" stroke="url(#clinicLogoGrad)" strokeWidth="2" strokeOpacity="0.2" />
                      {/* Medical cross */}
                      <rect x="88" y="55" width="24" height="90" rx="6" fill="url(#clinicLogoGrad)" fillOpacity="0.7" />
                      <rect x="55" y="88" width="90" height="24" rx="6" fill="url(#clinicLogoGrad)" fillOpacity="0.7" />
                      {/* Small heart accent */}
                      <path d="M100 130 C100 130, 88 118, 88 112 C88 107, 92 104, 96 104 C99 104, 100 106, 100 106 C100 106, 101 104, 104 104 C108 104, 112 107, 112 112 C112 118, 100 130, 100 130Z" fill="#5eead4" fillOpacity="0.6" />
                    </svg>
                  </div>

                  {/* Rx Symbol */}
                  <div className="mb-4 text-center">
                    <div className="text-[2rem] font-bold text-accent-light">℞</div>
                  </div>

                  {/* Patient & Prescriber Info */}
                  <div className="mb-6 space-y-3">
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Prescriber</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">{formattedPrescriber}</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Date</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">{getFullDate()}</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Patient</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">{patientName || "—"}</span>
                    </div>
                  </div>

                  {/* Medication Block */}
                  <div className="mb-6 rounded-xl bg-[rgba(139,92,246,0.06)] p-5">
                    <h3 className="text-[1.2rem] font-bold text-accent-light">Levothyroxine Sodium</h3>
                    <div className="mt-1 text-[1.05rem] font-semibold text-text-primary">
                      {prescribedDose} mcg — Take 1 tablet by mouth once daily
                    </div>
                    <div className="mt-2 text-[0.9rem] text-text-secondary leading-relaxed">
                      Take on an empty stomach, 30–60 minutes before breakfast. Wait at least 4 hours after taking calcium/iron supplements.
                    </div>
                  </div>

                  {/* Prescription Details */}
                  <div className="mb-6 space-y-3">
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Quantity</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">90 tablets (3-month supply)</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Refills</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">3 refills before next TSH assessment</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">TSH at assessment</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">
                        {tsh} mIU/L ({result?.status === "elevated" ? "Elevated" : result?.status === "low" ? "Low" : "Normal"})
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Previous dose</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary">{currentDose} mcg/day</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-border pb-2">
                      <span className="text-[0.9rem] text-text-muted">Clinical rationale</span>
                      <span className="text-[0.95rem] font-semibold text-text-primary text-right max-w-[60%]">
                        {result?.changeReason || "Dose adjustment based on clinical assessment."}
                      </span>
                    </div>
                  </div>

                  {/* Signature */}
                  <div className="border-t-2 border-border pt-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-[1.05rem] font-semibold text-text-primary">{formattedPrescriber}</div>
                        <div className="text-[0.8rem] text-text-muted">Electronic Prescription</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[1.3rem] font-bold text-accent-light italic" style={{ fontFamily: "Georgia, serif" }}>
                          {formattedPrescriber}
                        </div>
                        <div className="text-[0.8rem] text-text-muted">Digital Signature</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Print-Only Version (Minimal) */}
                <div id="prescription-print" className="hidden print:block">
                  {/* Print Header with clinic info and logo */}
                  <div className="mb-6 flex items-start justify-between border-b-2 border-gray-300 pb-5">
                    <div className="space-y-0.5">
                      <div className="text-[1.1rem] font-bold">ThyroBalance Clinic</div>
                      <div className="text-[0.8rem] text-gray-600">123 Health Avenue, Suite 400</div>
                      <div className="text-[0.8rem] text-gray-600">New York, NY 10016</div>
                      <div className="text-[0.8rem] text-gray-600">Phone: (555) 123-4567</div>
                      <div className="text-[0.8rem] text-gray-600">Fax: (555) 123-4568</div>
                      <div className="text-[0.8rem] text-gray-600">contact@thyrobalanceclinic.com</div>
                    </div>
                    <svg viewBox="0 0 200 200" fill="none" className="w-20 h-20 opacity-70" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="100" cy="100" r="95" fill="none" stroke="#9ca3af" strokeWidth="3" strokeOpacity="0.4" />
                      <circle cx="100" cy="100" r="70" fill="none" stroke="#9ca3af" strokeWidth="2" strokeOpacity="0.2" />
                      <rect x="88" y="55" width="24" height="90" rx="6" fill="#6b7280" fillOpacity="0.7" />
                      <rect x="55" y="88" width="90" height="24" rx="6" fill="#6b7280" fillOpacity="0.7" />
                      <path d="M100 130 C100 130, 88 118, 88 112 C88 107, 92 104, 96 104 C99 104, 100 106, 100 106 C100 106, 101 104, 104 104 C108 104, 112 107, 112 112 C112 118, 100 130, 100 130Z" fill="#9ca3af" fillOpacity="0.5" />
                    </svg>
                  </div>

                  {/* Rx Symbol */}
                  <div className="mb-4 text-center">
                    <div className="text-[2rem] font-bold">℞</div>
                  </div>

                  <div className="mb-6 space-y-3 text-[0.95rem]">
                    <div className="flex justify-between border-b border-dotted border-gray-300 pb-2">
                      <span className="text-gray-500">Prescriber</span>
                      <span className="font-semibold">{formattedPrescriber}</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-gray-300 pb-2">
                      <span className="text-gray-500">Date</span>
                      <span className="font-semibold">{getFullDate()}</span>
                    </div>
                    <div className="flex justify-between border-b border-dotted border-gray-300 pb-2">
                      <span className="text-gray-500">Patient</span>
                      <span className="font-semibold">{patientName || "—"}</span>
                    </div>
                  </div>

                  <div className="mb-6 rounded-lg border-l-4 border-gray-400 bg-gray-50 p-4">
                    <h3 className="text-[1.1rem] font-bold">Levothyroxine Sodium</h3>
                    <div className="mt-1 font-semibold">
                      {prescribedDose} mcg — Take 1 tablet by mouth once daily
                    </div>
                    <div className="mt-2 text-[0.85rem] text-gray-600">
                      Take on an empty stomach, 30–60 minutes before breakfast.
                    </div>
                  </div>

                  <div className="mb-6 space-y-3 text-[0.95rem]">
                    <div className="flex justify-between border-b border-dotted border-gray-300 pb-2">
                      <span className="text-gray-500">Quantity</span>
                      <span className="font-semibold">90 tablets (3-month supply)</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-300 pt-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="font-semibold">{formattedPrescriber}</div>
                        <div className="text-[0.75rem] text-gray-500">Electronic Prescription</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[1.2rem] font-bold italic" style={{ fontFamily: "Georgia, serif" }}>
                          {formattedPrescriber}
                        </div>
                        <div className="text-[0.75rem] text-gray-500">Digital Signature</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 grid grid-cols-2 gap-3 print-hide">
                  <button
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-2 rounded-lg border border-border bg-transparent px-6 py-3 text-[0.9rem] font-medium text-text-secondary transition-all hover:border-accent hover:text-text-primary hover:bg-[rgba(139,92,246,0.04)]"
                  >
                    Print / Save as PDF
                  </button>
                  {(() => {
                    const selectedPatient = patients.find((p) => p.id === selectedPatientId);
                    const patientEmail = selectedPatient?.email || "";
                    const patientPhone = selectedPatient?.phone || "";
                    const hasContact = patientEmail || patientPhone;
                    return (
                      <button
                        onClick={() => {
                          if (!hasContact) return;
                          if (patientEmail && patientPhone) {
                            sendReminderBoth(patientEmail, patientPhone, patientName, getRecheckDate(result?.recheckWeeks ?? 12));
                          } else if (patientEmail) {
                            sendReminderEmail(patientEmail, patientName, getRecheckDate(result?.recheckWeeks ?? 12));
                          } else {
                            sendReminderSMS(patientPhone, patientName, getRecheckDate(result?.recheckWeeks ?? 12));
                          }
                        }}
                        disabled={!hasContact}
                        className={`flex items-center justify-center gap-2 rounded-lg border px-6 py-3 text-[0.9rem] font-medium transition-all ${
                          hasContact
                            ? "bg-[rgba(34,197,94,0.08)] text-[#4ade80] hover:bg-[rgba(34,197,94,0.15)] hover:-translate-y-0.5 active:translate-y-0"
                            : "border-border bg-transparent text-text-muted opacity-50 cursor-not-allowed"
                        }`}
                      >
                        Send Reminder
                      </button>
                    );
                  })()}
                </div>
                {(() => {
                  const selectedPatient = patients.find((p) => p.id === selectedPatientId);
                  if (selectedPatientId && !selectedPatient?.email && !selectedPatient?.phone) {
                    return (
                      <div className="mt-2 text-center text-[0.8rem] text-text-muted print-hide">
                        Add email or phone to the patient to enable reminders.
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="mt-3 flex justify-center print-hide">
                  <button
                    onClick={handleReset}
                    className="rounded-lg border border-border bg-transparent px-6 py-2 text-[0.85rem] text-text-muted transition-all hover:border-accent hover:text-text-secondary hover:bg-[rgba(139,92,246,0.04)]"
                  >
                    Clear &amp; Start Over
                  </button>
                </div>
              </div>
            )}

            {/* Disclaimer */}
            {!showPrescription && (
              <p className="mt-6 text-center text-[0.75rem] leading-relaxed text-text-dim print-hide">
                This tool is intended as a clinical decision support aid only.
                <br />
                Always exercise clinical judgment and consider individual patient factors.
                <br />
                Not a substitute for professional medical advice.
              </p>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
