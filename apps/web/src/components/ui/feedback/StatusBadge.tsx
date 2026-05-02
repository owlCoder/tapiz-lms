// Badge component: attendance-status variant and generic variant+label variant.
import type { Row } from "../../../types/StatsRow";

const attendanceStyles: Record<Row["status"], string> = {
  Ispunio:    "bg-emerald-50 text-emerald-700",
  Rizik:      "bg-amber-50 text-amber-700",
  Nedovoljno: "bg-red-50 text-red-600",
};

interface AttendanceStatusProps {
  status: Row["status"];
  variant?: never;
  label?: never;
}

type Variant = "active" | "inactive" | "warning" | "success" | "danger";

const variantStyles: Record<Variant, string> = {
  active:   "bg-primary-50 text-primary-700",
  success:  "bg-primary-50 text-primary-700",
  inactive: "bg-gray-100 text-gray-500",
  warning:  "bg-amber-50 text-amber-700",
  danger:   "bg-red-50 text-red-600",
};

interface VariantLabelProps {
  variant: Variant;
  label: string;
  status?: never;
}

type StatusBadgeProps = AttendanceStatusProps | VariantLabelProps;

export function StatusBadge(props: StatusBadgeProps) {
  if ("status" in props && props.status !== undefined) {
    const cls = attendanceStyles[props.status];
    return (
      <span className={`inline-flex items-center gap-1 px-2 -ml-1 py-0.5 rounded-full text-xs font-medium ${cls}`}>
        {props.status}
      </span>
    );
  }

  const { variant, label } = props as VariantLabelProps;
  const cls = variantStyles[variant];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

export default StatusBadge;
