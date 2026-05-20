import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Alert, Check } from "../../../shared/components/icons";

interface Props { meetsRequirement: boolean; remainingAbsences: number; }

export const ThresholdBadge = React.memo(function ThresholdBadge({ meetsRequirement, remainingAbsences }: Props) {
  const { t } = useNamespace("dashboard");
  return meetsRequirement ? (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-good/30 bg-good/10 text-good shrink-0">
      <Check size={10} />{t("student.kpi.requirementMet")}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-warn/30 bg-warn/10 text-warn shrink-0">
      <Alert size={10} />{remainingAbsences > 0 ? t("student.kpi.remainingAbsences", { count: remainingAbsences }) : t("student.kpi.thresholdExceeded")}
    </span>
  );
});
