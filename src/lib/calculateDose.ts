const TABLET_STRENGTHS = [12.5, 25, 37.5, 50, 75, 88, 100, 112, 125, 137, 150, 175, 200];

function roundToTabletStrength(dose: number): number {
  let closest = TABLET_STRENGTHS[0];
  let minDiff = Math.abs(dose - closest);
  for (let i = 1; i < TABLET_STRENGTHS.length; i++) {
    const diff = Math.abs(dose - TABLET_STRENGTHS[i]);
    if (diff < minDiff) {
      minDiff = diff;
      closest = TABLET_STRENGTHS[i];
    }
  }
  return closest;
}

function clampDose(dose: number): number {
  return Math.max(12.5, dose);
}

export type TshStatus = "elevated" | "low" | "normal";

export type Etiology = "hashimoto" | "post_thyroidectomy" | "post_rai" | "other";

export interface DoseInput {
  currentDose: number;
  tsh: number;
  ft4: number | null;
  weight: number;
  age: number;
  targetLow: number;
  targetHigh: number;
  etiology: Etiology;
  isPregnant: boolean;
  weightGain: boolean;
  adherenceIssue: boolean;
}

export interface DoseResult {
  status: TshStatus;
  anchorLow: number;
  anchorHigh: number;
  anchorNote: string;
  doseChange: number;
  changeLabel: string;
  changeReason: string;
  lowEnd: number;
  highEnd: number;
  primaryDose: number;
  doseDisplay: string;
  recheckWeeks: number;
  weightNote: string;
  weightAdjustment: number;
  ft4Note: string | null;
  adherenceNote: string | null;
  dosePerKg: number;
}

export function classifyTSH(tsh: number, low: number, high: number): TshStatus {
  if (tsh > high) return "elevated";
  if (tsh < low) return "low";
  return "normal";
}

export function calculateDose(input: DoseInput): DoseResult {
  const {
    currentDose, tsh, ft4, weight, age,
    targetLow, targetHigh, etiology,
    isPregnant, weightGain, adherenceIssue,
  } = input;

  const status = classifyTSH(tsh, targetLow, targetHigh);

  // 1. Anchor dose range by etiology
  let anchorLow: number, anchorHigh: number, anchorNote: string;
  if (etiology === "post_thyroidectomy") {
    anchorLow = weight * 1.6;
    anchorHigh = weight * 1.8;
    anchorNote = "1.6–1.8 mcg/kg — post-thyroidectomy patients typically require full replacement dosing";
  } else if (etiology === "post_rai") {
    anchorLow = weight * 1.3;
    anchorHigh = weight * 1.6;
    anchorNote = "1.3–1.6 mcg/kg — RAI ablation is often less complete than surgery";
  } else {
    anchorLow = weight * 1.1;
    anchorHigh = weight * 1.3;
    anchorNote = "1.1–1.3 mcg/kg";
  }

  // 2. Pregnancy override — skip all other logic
  if (isPregnant) {
    const increase = Math.round(currentDose * 0.3);
    const newDose = clampDose(roundToTabletStrength(currentDose + increase));
    const dosePerKg = newDose / weight;
    return {
      status,
      anchorLow, anchorHigh, anchorNote,
      doseChange: newDose - currentDose,
      changeLabel: "Increase by ~30%",
      changeReason:
        "Pregnancy detected. Levothyroxine requirements typically increase 30–50% during pregnancy. " +
        "Recommend empiric increase and TSH recheck in 4 weeks using pregnancy-specific TSH targets, " +
        "which differ by trimester.",
      lowEnd: newDose,
      highEnd: newDose,
      primaryDose: newDose,
      doseDisplay: `${newDose} mcg/day`,
      recheckWeeks: 4,
      weightNote: "",
      weightAdjustment: 0,
      ft4Note: null,
      adherenceNote: null,
      dosePerKg,
    };
  }

  // 3. Dose adjustment by TSH status
  let doseChange = 0;
  let changeLabel = "";
  let changeReason = "";
  let recheckWeeks: number;

  if (status === "elevated") {
    if (age >= 65) {
      doseChange = 12.5;
      changeLabel = "Increase by 12.5 mcg";
      changeReason =
        `TSH (${tsh} mIU/L) is above target range (${targetLow}–${targetHigh} mIU/L). ` +
        `Patient is 65+; increases are capped at 12.5 mcg per step to reduce cardiac risk. ` +
        `Recheck sooner if palpitations, chest pain, or arrhythmia occur.`;
    } else {
      doseChange = 25;
      changeLabel = "Increase by 12.5–25 mcg";
      changeReason =
        `TSH (${tsh} mIU/L) is above target range (${targetLow}–${targetHigh} mIU/L). ` +
        `Increase dose by 12.5–25 mcg.`;
    }
    recheckWeeks = 6;
  } else if (status === "low") {
    recheckWeeks = 6;
    const lowThreshold = targetLow - 0.2;
    if (tsh < 0.1) {
      doseChange = -37.5;
      changeLabel = "Decrease by 25–50 mcg";
      changeReason =
        `TSH (${tsh} mIU/L) is markedly suppressed, well below target range (${targetLow}–${targetHigh} mIU/L). ` +
        `This may indicate overtreatment; consider evaluating for symptoms of hyperthyroidism. Decrease dose by 25–50 mcg.`;
    } else if (tsh < lowThreshold) {
      doseChange = -25;
      changeLabel = "Decrease by 25 mcg";
      changeReason =
        `TSH (${tsh} mIU/L) is moderately below target range (${targetLow}–${targetHigh} mIU/L). Decrease dose by 25 mcg.`;
    } else {
      doseChange = -12.5;
      changeLabel = "Decrease by 12.5 mcg";
      changeReason =
        `TSH (${tsh} mIU/L) is mildly below target range (${targetLow}–${targetHigh} mIU/L). Decrease dose by 12.5 mcg.`;
    }
  } else {
    changeReason =
      `TSH (${tsh} mIU/L) is within target range (${targetLow}–${targetHigh} mIU/L). Maintain current dose.`;
    changeLabel = "Maintain current dose";
    recheckWeeks = 12;
  }

  // 4. Weight gain adjustment
  let weightAdjustment = 0;
  let weightNote = "";
  if (weightGain && status === "elevated") {
    weightAdjustment = 25;
    weightNote = "Weight gain of ~5 kg with elevated TSH suggests consider an additional +25 mcg.";
  } else if (weightGain && status !== "elevated") {
    weightNote =
      "Weight gain noted, but TSH is not elevated. Recheck TSH in 6–8 weeks. No dose adjustment recommended at this time.";
  }

  // 5. Calculate final doses
  let lowEnd: number, highEnd: number, primaryDose: number;

  if (status === "elevated") {
    if (age >= 65) {
      lowEnd = highEnd = primaryDose = clampDose(
        roundToTabletStrength(currentDose + 12.5 + weightAdjustment)
      );
    } else {
      lowEnd = clampDose(roundToTabletStrength(currentDose + 12.5 + weightAdjustment));
      highEnd = clampDose(roundToTabletStrength(currentDose + 25 + weightAdjustment));
      primaryDose = lowEnd;
    }
  } else if (status === "low") {
    lowEnd = highEnd = primaryDose = clampDose(
      roundToTabletStrength(currentDose + doseChange + weightAdjustment)
    );
  } else {
    lowEnd = highEnd = primaryDose = clampDose(roundToTabletStrength(currentDose));
  }

  const doseDisplay =
    status === "elevated" && age < 65
      ? `${lowEnd}–${highEnd} mcg/day`
      : `${primaryDose} mcg/day`;

  // 6. Adherence note
  let adherenceNote: string | null = null;
  if (adherenceIssue && status === "elevated") {
    adherenceNote =
      "Note: Adherence/absorption issue flagged — timing with calcium, iron, coffee, or food can cause " +
      "a falsely elevated TSH reading even on an adequate dose. Before increasing the dose long-term, " +
      "consider confirming consistent dosing (empty stomach, 30-60 min before food, separated from calcium/iron by 4 hours) " +
      "and rechecking TSH in 6 weeks before committing to this increase.";
  }

  // 7. FT4 cross-check
  let ft4Note: string | null = null;
  if (ft4 !== null) {
    if (status === "elevated" && ft4 >= 0.8) {
      ft4Note =
        "TSH is elevated but FT4 is not low — this pattern can reflect subclinical hypothyroidism, " +
        "recent dose change not yet reflected in TSH (which lags 6–8 weeks), or lab variability. " +
        "Interpret TSH trend over FT4 snapshot.";
    } else if (status === "normal" && ft4 < 0.8) {
      ft4Note =
        "TSH is normal but FT4 is low — possible central (pituitary/hypothalamic) hypothyroidism, " +
        "where TSH is an unreliable marker. Consider further pituitary workup if not previously evaluated.";
    }
  }

  const dosePerKg = primaryDose / weight;

  return {
    status,
    anchorLow,
    anchorHigh,
    anchorNote,
    doseChange,
    changeLabel,
    changeReason,
    lowEnd,
    highEnd,
    primaryDose,
    doseDisplay,
    recheckWeeks,
    weightNote,
    weightAdjustment,
    ft4Note,
    adherenceNote,
    dosePerKg,
  };
}
