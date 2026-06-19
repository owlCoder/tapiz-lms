import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "../../features/billing";

export function AdminBillingStatusBadge({ status }: { status: InvoiceStatus }) {
  const { t } = useTranslation("admin");
  const tone = status === "paid"
    ? "border-good/40 bg-good/10 text-good"
    : status === "issued"
      ? "border-primary-300/40 bg-primary-300/10 text-primary-300"
      : status === "void"
        ? "border-danger/40 bg-danger/10 text-danger"
        : "border-border text-txt-3";

  return (
    <span className={`inline-flex items-center border px-2 py-1 font-mono text-[9px] uppercase tracking-[.12em] ${tone}`}>
      {t(`billing.statuses.${status}`, { defaultValue: status })}
    </span>
  );
}
