import { useTranslation } from "react-i18next";
import { StatusBadge } from "@tapizlabs/ui";
import { DIFFICULTY_LABEL_KEYS, DIFFICULTY_VARIANTS } from "./constants";
import type { DifficultyBadgeProps } from "./types";

export function DifficultyBadge({ difficulty }: DifficultyBadgeProps) {
  const { t } = useTranslation("knowledge");
  return <StatusBadge variant={DIFFICULTY_VARIANTS[difficulty]} label={t(DIFFICULTY_LABEL_KEYS[difficulty])} />;
}
