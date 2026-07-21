import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Info, Check } from "@tapizlabs/ui";
import type { ExamEligibilityStats } from "../../../utils/attendance";

interface Props { eligibility: ExamEligibilityStats; }

/**
 * Shows the "attendance cost" toward a subject's optional minAttendancePct exam-eligibility rule
 * (distinct from the absence-count ThresholdBadge). Only rendered when the subject has the rule
 * configured - most subjects don't, so this stays absent for them.
 */
export const ExamEligibilityBadge = React.memo(function ExamEligibilityBadge({ eligibility }: Props) {
  const { t } = useNamespace("dashboard");
  const { remainingAbsences, isEligible } = eligibility;

  if (!isEligible) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-danger/30 bg-danger/10 px-2 py-0.5 text-[11px] font-medium text-danger shrink-0">
        <Info size={10} />{t("student.exam.ineligible", { pct: eligibility.minAttendancePct })}
      </span>
    );
  }

  if (remainingAbsences === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-warn/30 bg-warn/10 px-2 py-0.5 text-[11px] font-medium text-warn shrink-0">
        <Info size={10} />{t("student.exam.lastChance", { pct: eligibility.minAttendancePct })}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-good/30 bg-good/10 px-2 py-0.5 text-[11px] font-medium text-good shrink-0">
      <Check size={10} />{t("student.exam.canMiss", { count: remainingAbsences, pct: eligibility.minAttendancePct })}
    </span>
  );
});
