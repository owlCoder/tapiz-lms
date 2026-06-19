import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionMenu, Ban, Button, CheckCircle, Download, Gear, PageHeader, Plus, Trash } from "@tapizlabs/ui";
import Layout from "../../shared/components/layout/UILayout";
import { AdminSearchInput, Field, InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useInvoices, formatMinor, type CreateInvoiceLinePayload } from "../../features/billing";
import { AdminBillingStatusBadge } from "./AdminBillingStatusBadge";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

const emptyLine = (): CreateInvoiceLinePayload => ({ description: "", quantity: 1, unitPriceMinor: 0 });

interface DraftForm {
  licenseId: number;
  buyerLegalName: string;
  buyerName: string;
  buyerAddress: string;
  buyerCity: string;
  buyerPib: string;
  buyerVatId: string;
  buyerEmail: string;
  lines: CreateInvoiceLinePayload[];
}

const emptyDraft = (): DraftForm => ({
  licenseId: 0, buyerLegalName: "", buyerName: "", buyerAddress: "", buyerCity: "",
  buyerPib: "", buyerVatId: "", buyerEmail: "", lines: [emptyLine()],
});

export default function AdminBillingPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const invoices = useInvoices();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<DraftForm>(emptyDraft());

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices.data ?? [];
    return (invoices.data ?? []).filter((i) =>
      [i.number, i.buyerLegalName, i.buyerName, i.status].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [invoices.data, search]);

  const setLine = (idx: number, patch: Partial<CreateInvoiceLinePayload>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)) }));

  const createDraft = () => {
    invoices.createDraft.mutate({
      licenseId: form.licenseId,
      buyerLegalName: form.buyerLegalName || null,
      buyerName: form.buyerName || null,
      buyerAddress: form.buyerAddress || null,
      buyerCity: form.buyerCity || null,
      buyerPib: form.buyerPib || null,
      buyerVatId: form.buyerVatId || null,
      buyerEmail: form.buyerEmail || null,
      lines: form.lines.filter((l) => l.description.trim() && l.unitPriceMinor >= 0),
    }, { onSuccess: () => setForm(emptyDraft()) });
  };

  return (
    <Layout wide>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<Gear size={18} />}
          title={t("billing.title")}
          subtitle={t("billing.subtitle", { count: invoices.data?.length ?? 0 })}
        />

        <InfoBanner text={t("billing.info")} />

        {/* ── Nova faktura (nacrt) ── */}
        <section className="min-w-0 border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4 sm:p-5 space-y-4 animate-fade-in-up">
          <SectionHeader num="+" title={t("billing.newSection")} />
          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
            <Field label={t("billing.form.licenseId")}>
              <input type="number" min={1} value={form.licenseId || ""} onChange={(e) => setForm((f) => ({ ...f, licenseId: Number(e.target.value) }))} className={inputClass} />
            </Field>
            <Field label={t("billing.form.buyerLegalName")}>
              <input value={form.buyerLegalName} onChange={(e) => setForm((f) => ({ ...f, buyerLegalName: e.target.value }))} className={inputClass} />
            </Field>
            <Field label={t("billing.form.buyerPib")}>
              <input value={form.buyerPib} onChange={(e) => setForm((f) => ({ ...f, buyerPib: e.target.value }))} className={inputClass} />
            </Field>
            <Field label={t("billing.form.buyerAddress")}>
              <input value={form.buyerAddress} onChange={(e) => setForm((f) => ({ ...f, buyerAddress: e.target.value }))} className={inputClass} />
            </Field>
            <Field label={t("billing.form.buyerCity")}>
              <input value={form.buyerCity} onChange={(e) => setForm((f) => ({ ...f, buyerCity: e.target.value }))} className={inputClass} />
            </Field>
            <Field label={t("billing.form.buyerEmail")}>
              <input value={form.buyerEmail} onChange={(e) => setForm((f) => ({ ...f, buyerEmail: e.target.value }))} className={inputClass} />
            </Field>
          </div>

          {/* stavke */}
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{t("billing.form.lines")}</div>
            {form.lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_90px_140px_auto]">
                <input value={line.description} onChange={(e) => setLine(idx, { description: e.target.value })} placeholder={t("billing.form.lineDescription")} className={inputClass} />
                <input type="number" min={1} value={line.quantity} onChange={(e) => setLine(idx, { quantity: Number(e.target.value) })} placeholder={t("billing.form.quantity")} className={inputClass} />
                <input type="number" min={0} value={line.unitPriceMinor} onChange={(e) => setLine(idx, { unitPriceMinor: Number(e.target.value) })} placeholder={t("billing.form.unitPriceMinor")} className={inputClass} />
                <Button variant="ghost" size="sm" icon={<Trash size={14} />} onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }))} disabled={form.lines.length === 1} />
              </div>
            ))}
            <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, emptyLine()] }))}>
              {t("billing.form.addLine")}
            </Button>
          </div>

          <div className="flex justify-end">
            <Button variant="primary" icon={<Plus size={14} />} onClick={createDraft} loading={invoices.createDraft.isPending} disabled={!form.licenseId}>
              {t("billing.actions.createDraft")}
            </Button>
          </div>
        </section>

        {/* ── Lista ── */}
        <section>
          <SectionHeader num="01" title={t("billing.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput value={search} onChange={setSearch} placeholder={t("billing.searchPlaceholder")} width={380} />
          </div>
          <div className="max-w-full overflow-x-auto border border-border bg-ink-200">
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
                ].map((h) => <th key={h} className="px-3 py-2 font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {invoices.isLoading ? (
                  <tr><td colSpan={7} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{tc("common.loading")}</td></tr>
                ) : rows.map((inv) => (
                  <tr key={inv.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3 font-mono text-xs text-txt-1">{inv.number ?? `#${inv.id}`}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-2">{inv.buyerLegalName ?? inv.buyerName ?? "—"}</td>
                    <td className="px-3 py-3"><AdminBillingStatusBadge status={inv.status} /></td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-1 text-right">{formatMinor(inv.totalMinor, inv.currency)}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-3">{formatDate(inv.issueDate)}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-3">{formatDate(inv.dueDate)}</td>
                    <td className="px-3 py-3">
                      <ActionMenu
                        label={t("billing.columns.actions")}
                        icon={<Gear size={12} />}
                        buttonVariant="secondary"
                        buttonSize="sm"
                        buttonClassName="h-8 px-3 text-xs"
                        menuStyle={{ minWidth: "12rem" }}
                        items={[
                          ...(inv.status === "draft" ? [{
                            key: "issue", label: t("billing.actions.issue"), icon: <CheckCircle size={14} />,
                            onSelect: () => invoices.issue.mutate(inv.id),
                          }] : []),
                          ...(inv.status === "issued" ? [{
                            key: "markPaid", label: t("billing.actions.markPaid"), icon: <CheckCircle size={14} />,
                            onSelect: () => {
                              const ref = window.prompt(t("billing.actions.paymentRefPrompt") ?? "");
                              if (ref) invoices.markPaid.mutate({ id: inv.id, payload: { paymentRef: ref } });
                            },
                          }] : []),
                          ...(inv.status !== "draft" ? [{
                            key: "download", label: t("billing.actions.download"), icon: <Download size={14} />,
                            onSelect: () => invoices.downloadPdf(inv.id, inv.number),
                          }] : []),
                          ...(inv.status !== "void" ? [{
                            key: "void", label: t("billing.actions.void"), icon: <Ban size={14} />, danger: true,
                            onSelect: () => {
                              const reason = window.prompt(t("billing.actions.voidPrompt") ?? "");
                              if (reason) invoices.voidInvoice.mutate({ id: inv.id, payload: { reason } });
                            },
                          }] : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
                {!invoices.isLoading && rows.length === 0 && (
                  <tr><td colSpan={7} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{t("billing.empty")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}
