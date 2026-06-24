import { useTranslation } from "react-i18next";
import type { LicenseDto } from "../../features/license";

export function AdminLicenseStatusBadge({ status }: { status: LicenseDto["status"] }) {
  const { t } = useTranslation("admin");
  const tone = status === "active"
    ? "border-good/40 bg-good/10 text-good"
    : status === "revoked"
      ? "border-danger/40 bg-danger/10 text-danger"
      : "border-border text-txt-3";

  return (
    <span className={`inline-flex items-center border px-2 py-1 font-mono text-[9px] uppercase tracking-[.12em] ${tone}`}>
      {t(`licenses.statuses.${status}`, { defaultValue: status })}
    </span>
  );
}
