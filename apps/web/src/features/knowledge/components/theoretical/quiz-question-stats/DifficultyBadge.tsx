import { useTranslation } from "react-i18next";
import { DIFFICULTY_COLORS, DIFFICULTY_LABEL_KEYS } from "./constants";
import type { DifficultyBadgeProps } from "./types";

export function DifficultyBadge({ difficulty }: DifficultyBadgeProps) {
  const { t } = useTranslation("knowledge");
  const color = DIFFICULTY_COLORS[difficulty];

  return (
    <span className="text-[10px] font-mono px-1.5 py-0.5 shrink-0" style={{ color, border: `1px solid ${color}`, background: `${color}14` }}>
      {t(DIFFICULTY_LABEL_KEYS[difficulty])}
    </span>
  );
}
