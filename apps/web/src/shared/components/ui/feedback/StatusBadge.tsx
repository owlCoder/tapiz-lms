import { useTranslation } from "react-i18next";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { Row } from "../../../../shared/types/StatsRow";

const BASE =
  "inline-flex items-center px-2 py-0.5 border font-mono text-[9px] tracking-[0.15em] uppercase font-medium";

const attendanceStyles: Record<Row["status"], string> = {
  Ispunio:    "border-[var(--color-good)]  text-[var(--color-good)]",
  Rizik:      "border-[var(--color-warn)]  text-[var(--color-warn)]",
  Nedovoljno: "border-[var(--color-warn)]  text-[var(--color-warn)]",
};

interface AttendanceStatusProps {
  status: Row["status"];
  variant?: never;
  label?: never;
  active?: never;
}

type Variant = "active" | "inactive" | "warning" | "success" | "danger" | "pending";

const variantStyles: Record<Variant, string> = {
  active:   "border-[var(--color-primary-300)] text-[var(--color-primary-300)]",
  success:  "border-[var(--color-good)]        text-[var(--color-good)]",
  inactive: "border-[var(--color-txt-4)]       text-[var(--color-txt-4)]",
  warning:  "border-[var(--color-warn)]         text-[var(--color-warn)]",
  danger:   "border-[var(--color-warn)]         text-[var(--color-warn)]",
  pending:  "border-[var(--color-txt-3)]        text-[var(--color-txt-3)]",
};

interface VariantLabelProps {
  variant: Variant;
  label: string;
  status?: never;
  active?: never;
}

interface ActiveStatusProps {
  active: boolean;
  status?: never;
  variant?: never;
  label?: never;
}

type StatusBadgeProps = AttendanceStatusProps | VariantLabelProps | ActiveStatusProps;

export function StatusBadge(props: StatusBadgeProps) {
  const { t } = useTranslation("misc");
  const { t: tAdmin } = useNamespace("admin");

  if ("status" in props && props.status !== undefined) {
    return (
      <span className={`${BASE} ${attendanceStyles[props.status]}`}>
        {t(`attendance.status.${props.status}`, { defaultValue: props.status })}
      </span>
    );
  }

  if ("active" in props && props.active !== undefined) {
    const variant = props.active ? "active" : "inactive";

    return (
      <span className={`${BASE} ${variantStyles[variant]}`}>
        {tAdmin(props.active ? "shared.status.active" : "shared.status.inactive")}
      </span>
    );
  }

  const { variant, label } = props as VariantLabelProps;
  return (
    <span className={`${BASE} ${variantStyles[variant]}`}>
      {label}
    </span>
  );
}
