// Unified badge component: attendance-status variant, generic variant+label variant, and system-health widget.
import { useEffect, useState } from "react";
import apiClient from "../../../services/apiClient";
import { Alert, CheckCircle } from "../../icons";
import { StatusModal } from "../healthcheck/StatusModal";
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

export function SystemHealthBadge() {
  const [healthy, setHealthy] = useState<boolean | null>(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await apiClient.get<{ status: string }>("/health");
        setHealthy(res.data.status === "healthy");
      } catch {
        setHealthy(false);
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 120000);
    return () => clearInterval(interval);
  }, []);

  if (healthy === null) return null;

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className={`
          group inline-flex items-center gap-2 px-3 py-1.5 rounded-full
          text-xs font-medium transition-all duration-200
          shadow-sm hover:shadow-md active:scale-95
          ${
            healthy
              ? "bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100"
              : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
          }
        `}
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`
            animate-ping absolute inline-flex h-full w-full rounded-full opacity-75
            ${healthy ? "bg-primary-400" : "bg-amber-400"}
          `}
          />
          <span
            className={`
            relative inline-flex rounded-full h-2 w-2
            ${healthy ? "bg-primary-500" : "bg-amber-500"}
          `}
          />
        </span>
        {healthy ? (
          <>
            <CheckCircle size={12} />
            <span>Sistem OK</span>
          </>
        ) : (
          <>
            <Alert size={12} />
            <span>Problem</span>
          </>
        )}
      </button>
      <StatusModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}

export default SystemHealthBadge;
