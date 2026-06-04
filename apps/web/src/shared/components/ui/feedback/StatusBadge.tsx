import { StatusBadge as TapizStatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { Row } from "../../../../shared/types/StatsRow";

type Variant = "active" | "inactive" | "warning" | "success" | "danger" | "pending";

interface AttendanceStatusProps {
  status: Row["status"];
  variant?: never;
  label?: never;
  active?: never;
}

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

const attendanceVariant: Record<Row["status"], Variant> = {
  Ispunio: "success",
  Rizik: "warning",
  Nedovoljno: "danger",
};

export function StatusBadge(props: StatusBadgeProps) {
  const { t } = useNamespace("misc");
  const { t: tAdmin } = useNamespace("admin");

  if ("status" in props && props.status !== undefined) {
    return (
      <TapizStatusBadge
        variant={attendanceVariant[props.status]}
        label={t(`attendance.status.${props.status}`, { defaultValue: props.status })}
      />
    );
  }

  if ("active" in props && props.active !== undefined) {
    return (
      <TapizStatusBadge
        variant={props.active ? "active" : "inactive"}
        label={tAdmin(props.active ? "shared.status.active" : "shared.status.inactive")}
      />
    );
  }

  const { label, variant } = props as VariantLabelProps;
  return <TapizStatusBadge label={label} variant={variant} />;
}
