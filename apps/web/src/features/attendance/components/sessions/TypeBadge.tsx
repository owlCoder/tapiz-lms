import { useTranslation } from "react-i18next";
import { SessionType, TYPE_COLORS } from "../../../../constants/SessionTypes";

interface TypeBadgeProps {
  type: SessionType;
}

export function TypeBadge({ type }: TypeBadgeProps) {
  const { t } = useTranslation("attendance");
  const cls = TYPE_COLORS[type] ?? "rounded-md border border-border-hi text-txt-3";
  const label = t(`sessionTypes.${type}`, { defaultValue: type });
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium ${cls}`}
    >
      {label}
    </span>
  );
}
