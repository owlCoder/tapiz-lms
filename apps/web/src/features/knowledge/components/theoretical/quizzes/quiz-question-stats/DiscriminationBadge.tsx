import { useTranslation } from "react-i18next";
import { StatusBadge } from "@tapizlabs/ui";
import { DISCRIMINATION_LABEL_KEYS, DISCRIMINATION_VARIANTS } from "./constants";
import type { DiscriminationBadgeProps } from "./types";

export function DiscriminationBadge({ value, label }: DiscriminationBadgeProps) {
  const { t } = useTranslation("knowledge");

  if (value === null || label === null) {
    return <span className="text-xs text-txt-4">-</span>;
  }

  return (
    <span title={`${t(DISCRIMINATION_LABEL_KEYS[label])} (${value.toFixed(2)})`}>
      <StatusBadge variant={DISCRIMINATION_VARIANTS[label]} label={value.toFixed(2)} />
    </span>
  );
}
