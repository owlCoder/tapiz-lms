import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "../../features/billing";

export function AdminBillingStatusBadge({ status }: { status: InvoiceStatus }) {
  const { t } = useTranslation("admin");
  const tone = status === "paid"
    ? "border-good/40 bg-good/10 text-good"
    : status === "issued"
      ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
      : status === "void"
        ? "border-danger/40 bg-danger/10 text-danger"
        : "border-border/60 text-txt-3";

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-semibold ${tone}`}>
      {t(`billing.statuses.${status}`, { defaultValue: status })}
    </span>
  );
}
