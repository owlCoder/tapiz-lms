import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { ActionMenu, Ban, CheckCircle, Download, Edit, Gear } from "@tapizlabs/ui";
import { formatMinor, type useInvoices } from "../../../features/billing";
import { AdminBillingStatusBadge } from "../AdminBillingStatusBadge";
import { formatDate } from "./types";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

type InvoiceRow = ReturnType<typeof useInvoices>["data"] extends (infer T)[] | undefined ? T : never;

interface Props {
  rows: InvoiceRow[];
  isLoading: boolean;
  onEdit: (id: number) => void;
  onIssue: (id: number) => void;
  onMarkPaid: (id: number) => void;
  onDownload: (id: number, number: string | null) => void;
  onVoid: (id: number) => void;
}

export function AdminBillingInvoiceTable({ rows, isLoading, onEdit, onIssue, onMarkPaid, onDownload, onVoid }: Props) {
  const { t } = useTranslation("admin");

  return (
    <div className="rounded-lg max-w-full overflow-hidden border border-border bg-ink-200">
      <div className="overflow-x-auto">
        <table className="min-w-190 w-full text-left border-collapse">
          <thead className="bg-ink-300 border-b border-border">
            <tr>{[
              t("billing.columns.number"),
              t("billing.columns.buyer"),
              t("billing.columns.status"),
              t("billing.columns.total"),
              t("billing.columns.issued"),
              t("billing.columns.due"),
              t("billing.columns.actions"),
            ].map((h) => <th key={h} className="px-3 py-2 text-2xs font-semibold text-txt-4">{h}</th>)}</tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7}><PageLoadingState size="compact" /></td></tr>
            ) : rows.map((inv) => (
              <tr key={inv.id} className="border-b border-border last:border-b-0">
                <td className="px-3 py-3 text-xs text-txt-1">{inv.number ?? `#${inv.id}`}</td>
                <td className="px-3 py-3 text-xs text-txt-2">{inv.buyerLegalName ?? inv.buyerName ?? "-"}</td>
                <td className="px-3 py-3"><AdminBillingStatusBadge status={inv.status} /></td>
                <td className="px-3 py-3 text-xs text-txt-1 text-right">{formatMinor(inv.totalMinor, inv.currency)}</td>
                <td className="px-3 py-3 text-xs text-txt-3">{formatDate(inv.issueDate)}</td>
                <td className="px-3 py-3 text-xs text-txt-3">{formatDate(inv.dueDate)}</td>
                <td className="px-3 py-3">
                  <ActionMenu
                    label={t("billing.columns.actions")}
                    icon={<Gear size={12} />}
                    buttonVariant="secondary"
                    buttonSize="xs"
                    menuStyle={{ minWidth: "12rem" }}
                    items={[
                      ...(inv.status === "draft" ? [{
                        key: "edit", label: t("billing.actions.edit"), icon: <Edit size={14} />,
                        onSelect: () => onEdit(inv.id),
                      }] : []),
                      ...(inv.status === "draft" ? [{
                        key: "issue", label: t("billing.actions.issue"), icon: <CheckCircle size={14} />,
                        onSelect: () => onIssue(inv.id),
                      }] : []),
                      ...(inv.status === "issued" ? [{
                        key: "markPaid", label: t("billing.actions.markPaid"), icon: <CheckCircle size={14} />,
                        onSelect: () => onMarkPaid(inv.id),
                      }] : []),
                      ...(inv.status !== "draft" ? [{
                        key: "download", label: t("billing.actions.download"), icon: <Download size={14} />,
                        onSelect: () => onDownload(inv.id, inv.number),
                      }] : []),
                      ...(inv.status !== "void" ? [{
                        key: "void", label: t("billing.actions.void"), icon: <Ban size={14} />, danger: true,
                        onSelect: () => onVoid(inv.id),
                      }] : []),
                    ]}
                  />
                </td>
              </tr>
            ))}
            {!isLoading && rows.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-6">
                    <TableEmptyState size="compact" glyph="billing" message={t("billing.empty")} />
                  </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
