import { useTranslation } from "react-i18next";
import { DISCRIMINATION_COLORS, DISCRIMINATION_LABEL_KEYS } from "./constants";
import type { DiscriminationBadgeProps } from "./types";

export function DiscriminationBadge({ value, label }: DiscriminationBadgeProps) {
  const { t } = useTranslation("knowledge");

  if (value === null || label === null) {
    return <span className="text-[10px] font-mono text-txt-4">—</span>;
  }

  const color = DISCRIMINATION_COLORS[label];

  return (
    <span
      className="text-[10px] font-mono px-1.5 py-0.5 shrink-0"
      style={{ color, border: `1px solid ${color}`, background: `${color}14` }}
      title={`${t(DISCRIMINATION_LABEL_KEYS[label])} (${value.toFixed(2)})`}
    >
      {value.toFixed(2)}
    </span>
  );
}
