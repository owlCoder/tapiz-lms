import { useTranslation } from "react-i18next";
import type { LicenseDto } from "../../features/license";

export function AdminLicenseStatusBadge({ status }: { status: LicenseDto["status"] }) {
  const { t } = useTranslation("admin");
  const tone = status === "active"
    ? "border-good/40 bg-good/10 text-good"
    : status === "revoked"
      ? "border-warn/40 bg-warn/10 text-warn"
      : "border-border/60 text-txt-3";

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-semibold ${tone}`}>
      {t(`licenses.statuses.${status}`, { defaultValue: status })}
    </span>
  );
}
