import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import {
  Accordion, ActionMenu, Ban, BaseModal, Button, CheckCircle, Download, Edit, FormError, Gear,
  Input, PageHeader, Plus, Receipt, SidePanel, Textarea, Trash, useToast,
} from "@tapizlabs/ui";
import { AdminSearchInput, Field, InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useInvoices, formatMinor, type CreateInvoiceLinePayload } from "../../features/billing";
import { useLicenses } from "../../features/license";
import { isEarlyRenewalEligible, applyEarlyRenewalDiscount, EARLY_RENEWAL_DISCOUNT_PERCENT } from "@tapizlabs/sdk/license";
import { AdminBillingStatusBadge } from "./AdminBillingStatusBadge";

interface Institution { id: number; name: string; shortName: string; city?: string | null; contactEmail?: string | null }

function formatDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

const emptyLine = (): CreateInvoiceLinePayload => ({ description: "", quantity: 1, unitPriceMinor: 0 });

interface DraftForm {
  boundType: "faculty" | "university";
  universityId: number | null;
  boundId: number | null;
  plan: "starter" | "pro" | "institution";
  durationDays: number;
  buyerLegalName: string;
  buyerAddress: string;
  buyerCity: string;
  buyerPib: string;
  buyerVatId: string;
  buyerEmail: string;
  lines: CreateInvoiceLinePayload[];
}

const emptyDraft = (): DraftForm => ({
  boundType: "faculty", universityId: null, boundId: null, plan: "institution", durationDays: 365,
  buyerLegalName: "", buyerAddress: "", buyerCity: "", buyerPib: "", buyerVatId: "", buyerEmail: "",
  lines: [emptyLine()],
});

export default function AdminBillingPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const invoices = useInvoices();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<DraftForm>(emptyDraft());
  const [formError, setFormError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  // Panel forme: null = zatvoreno, "new" = kreiranje, broj = izmena tog nacrta.
  const [editTarget, setEditTarget] = useState<"new" | number | null>(null);
  // Collapsible sekcije forme; kreće otvorena "buyer", auto-prelazi na "lines" kad je kupac popunjen.
  const [openSections, setOpenSections] = useState<string[]>(["buyer"]);
  const toggleSection = (id: string) =>
    setOpenSections((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));
  // Modali za radnje koje traže unos (zamena za window.prompt — dizajn sistem).
  const [payModal, setPayModal] = useState<{ id: number; ref: string } | null>(null);
  const [voidModal, setVoidModal] = useState<{ id: number; reason: string } | null>(null);

  const { data: universities = [] } = useQuery<Institution[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });
  const { data: faculties = [] } = useQuery<Institution[]>({
    queryKey: ["admin", "faculties", form.universityId],
    queryFn: () => adminService.getFaculties(form.universityId!).then((r) => r.data),
    enabled: form.boundType === "faculty" && form.universityId != null,
  });
  const licenses = useLicenses();

  // Postojeća licenca vezana za izabranu instituciju — koristi se samo za prikaz
  // popusta za ranu obnovu; nije obavezna (nova institucija još nema licencu).
  const boundLicense = useMemo(
    () => (licenses.data ?? []).find((l) => l.boundType === form.boundType && l.boundId === form.boundId) ?? null,
    [licenses.data, form.boundType, form.boundId],
  );
  const earlyRenewalEligible = !!boundLicense && isEarlyRenewalEligible(boundLicense);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices.data ?? [];
    return (invoices.data ?? []).filter((i) =>
      [i.number, i.buyerLegalName, i.buyerName, i.status].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [invoices.data, search]);

  const setLine = (idx: number, patch: Partial<CreateInvoiceLinePayload>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)) }));

  // Auto-popuni podatke kupca kad se izabere institucija (uz kasniji ručni edit).
  const pickInstitution = (inst: Institution | undefined) =>
    setForm((f) => ({
      ...f,
      boundId: inst?.id ?? null,
      buyerLegalName: inst?.name ?? f.buyerLegalName,
      buyerCity: inst?.city ?? f.buyerCity,
      buyerEmail: inst?.contactEmail ?? f.buyerEmail,
    }));

  // Auto-collapse "buyer" → otvori "lines" jednom, kad kupac postane validan (smooth UX).
  const autoCollapsedRef = useRef(false);
  const buyerComplete = !!form.boundId && !!form.buyerLegalName.trim() && !!form.buyerAddress.trim() && !!form.buyerPib.trim();
  useEffect(() => {
    if (editTarget === null) return;
    if (buyerComplete && !autoCollapsedRef.current) {
      autoCollapsedRef.current = true;
      setOpenSections(["lines"]);
    }
  }, [buyerComplete, editTarget]);

  const openCreate = () => {
    setForm(emptyDraft());
    setFormError(null);
    setShowErrors(false);
    setOpenSections(["buyer"]);
    autoCollapsedRef.current = false;
    setEditTarget("new");
  };

  const openEdit = async (id: number) => {
    setFormError(null);
    setShowErrors(false);
    setOpenSections(["buyer"]);
    autoCollapsedRef.current = false;
    try {
      const inv = await invoices.get(id);
      setForm({
        boundType: (inv.boundType ?? "faculty") as DraftForm["boundType"],
        universityId: null,
        boundId: inv.boundId ?? null,
        plan: (inv.plan ?? "institution") as DraftForm["plan"],
        durationDays: inv.durationDays ?? 365,
        buyerLegalName: inv.buyerLegalName ?? "",
        buyerAddress: inv.buyerAddress ?? "",
        buyerCity: inv.buyerCity ?? "",
        buyerPib: inv.buyerPib ?? "",
        buyerVatId: inv.buyerVatId ?? "",
        buyerEmail: inv.buyerEmail ?? "",
        lines: inv.lines.length
          ? inv.lines.map((l) => ({ description: l.description, quantity: l.quantity, unitPriceMinor: l.unitPriceMinor }))
          : [emptyLine()],
      });
      setEditTarget(id);
    } catch (e: unknown) {
      showToast(extractError(e) ?? t("billing.errors.generic"), false);
    }
  };

  const closePanel = () => setEditTarget(null);

  // Poreska polja obavezna za izdavanje — validiramo u formi, ne tek pri issue.
  const missingTaxFields = !form.buyerLegalName.trim() || !form.buyerAddress.trim() || !form.buyerPib.trim();
  const validLines = form.lines.filter((l) => l.description.trim() && l.unitPriceMinor >= 0);

  const saveDraft = () => {
    setShowErrors(true);
    setFormError(null);
    if (!form.boundId) { setFormError(t("billing.errors.pickInstitution")); return; }
    if (!validLines.length) { setFormError(t("billing.errors.noLines")); return; }
    if (missingTaxFields) { setFormError(t("billing.errors.taxFieldsRequired")); return; }

    const payload = {
      boundType: form.boundType,
      boundId: form.boundId,
      plan: form.plan,
      durationDays: form.durationDays,
      buyerLegalName: form.buyerLegalName || null,
      buyerAddress: form.buyerAddress || null,
      buyerCity: form.buyerCity || null,
      buyerPib: form.buyerPib || null,
      buyerVatId: form.buyerVatId || null,
      buyerEmail: form.buyerEmail || null,
      lines: validLines,
    };
    const onError = (e: unknown) => setFormError(extractError(e) ?? t("billing.errors.generic"));

    if (editTarget === "new") {
      invoices.createDraft.mutate(payload, {
        onSuccess: () => { closePanel(); showToast(t("billing.toasts.created"), true); },
        onError,
      });
    } else if (typeof editTarget === "number") {
      invoices.updateDraft.mutate({ id: editTarget, payload }, {
        onSuccess: () => { closePanel(); showToast(t("billing.toasts.updated"), true); },
        onError,
      });
    }
  };

  const institutions = form.boundType === "faculty" ? faculties : universities;
  const savePending = invoices.createDraft.isPending || invoices.updateDraft.isPending;

  // Živi pregled iznosa (PDV 20% na zbir osnovica — kao backend money helper).
  const previewSubtotal = form.lines.reduce((s, l) => s + l.quantity * l.unitPriceMinor, 0);
  const previewVat = Math.round((previewSubtotal * 2000) / 10000);
  const previewTotal = previewSubtotal + previewVat;

  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<Receipt size={18} />}
          title={t("billing.title")}
          subtitle={t("billing.subtitle", { count: invoices.data?.length ?? 0 })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
              {t("billing.actions.createDraft")}
            </Button>
          }
        />

        <InfoBanner text={t("billing.info")} />

        {/* Lista */}
        <section>
          <SectionHeader num="01" title={t("billing.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput value={search} onChange={setSearch} placeholder={t("billing.searchPlaceholder")} width={380} />
          </div>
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
                ].map((h) => <th key={h} className="px-3 py-2 text-[11px] font-semibold text-txt-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {invoices.isLoading ? (
                  <tr><td colSpan={7} className="px-3 py-8 text-center text-xs text-txt-4">{tc("common.loading")}</td></tr>
                ) : rows.map((inv) => (
                  <tr key={inv.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3 text-xs text-txt-1">{inv.number ?? `#${inv.id}`}</td>
                    <td className="px-3 py-3 text-xs text-txt-2">{inv.buyerLegalName ?? inv.buyerName ?? "—"}</td>
                    <td className="px-3 py-3"><AdminBillingStatusBadge status={inv.status} /></td>
                    <td className="px-3 py-3 text-xs text-txt-1 text-right">{formatMinor(inv.totalMinor, inv.currency)}</td>
                    <td className="px-3 py-3 text-xs text-txt-3">{formatDate(inv.issueDate)}</td>
                    <td className="px-3 py-3 text-xs text-txt-3">{formatDate(inv.dueDate)}</td>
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
                            key: "edit", label: t("billing.actions.edit"), icon: <Edit size={14} />,
                            onSelect: () => { void openEdit(inv.id); },
                          }] : []),
                          ...(inv.status === "draft" ? [{
                            key: "issue", label: t("billing.actions.issue"), icon: <CheckCircle size={14} />,
                            onSelect: () => invoices.issue.mutate(inv.id, {
                              onSuccess: () => showToast(t("billing.toasts.issued"), true),
                              onError: (e: unknown) => showToast(extractError(e) ?? t("billing.errors.generic"), false),
                            }),
                          }] : []),
                          ...(inv.status === "issued" ? [{
                            key: "markPaid", label: t("billing.actions.markPaid"), icon: <CheckCircle size={14} />,
                            onSelect: () => setPayModal({ id: inv.id, ref: "" }),
                          }] : []),
                          ...(inv.status !== "draft" ? [{
                            key: "download", label: t("billing.actions.download"), icon: <Download size={14} />,
                            onSelect: () => invoices.downloadPdf(inv.id, inv.number),
                          }] : []),
                          ...(inv.status !== "void" ? [{
                            key: "void", label: t("billing.actions.void"), icon: <Ban size={14} />, danger: true,
                            onSelect: () => setVoidModal({ id: inv.id, reason: "" }),
                          }] : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
                {!invoices.isLoading && rows.length === 0 && (
                  <tr><td colSpan={7} className="px-3 py-8 text-center text-xs text-txt-4">{t("billing.empty")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
          </div>
        </section>
      </div>

      {/* Nova / izmena nacrta — SidePanel forma */}
      <SidePanel
        isOpen={editTarget !== null}
        onClose={closePanel}
        title={editTarget === "new" ? t("billing.form.titleNew") : t("billing.form.titleEdit")}
        subtitle={editTarget === "new" ? t("billing.form.subtitleNew") : t("billing.form.subtitleEdit")}
        icon={<Gear size={18} />}
        width="lg"
        closeLabel={tc("common.cancel")}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<CheckCircle size={14} />} loading={savePending} disabled={!form.boundId} onClick={saveDraft}>
              {editTarget === "new" ? t("billing.actions.createDraft") : t("billing.actions.saveDraft")}
            </Button>
            <Button variant="secondary" fullWidth icon={<Ban size={14} />} onClick={closePanel} disabled={savePending}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <FormError message={formError} />

          <Accordion
            openIds={openSections}
            onToggle={toggleSection}
            allowMultiple
            items={[
              {
                id: "buyer",
                title: t("billing.form.sectionBuyer"),
                meta: buyerComplete ? <CheckCircle size={14} className="text-signal-400" /> : null,
                content: (
                  <div className="space-y-4">
                    {earlyRenewalEligible && (
                      <InfoBanner
                        text={t("billing.discount.eligibleBanner", { percent: EARLY_RENEWAL_DISCOUNT_PERCENT })}
                      />
                    )}
                    {/* Institucija + plan */}
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label={t("billing.form.boundType")}>
                        <select
                          value={form.boundType}
                          onChange={(e) => setForm((f) => ({ ...f, boundType: e.target.value as DraftForm["boundType"], universityId: null, boundId: null }))}
                          className={inputClass}
                        >
                          <option value="faculty">{t("billing.form.faculty")}</option>
                          <option value="university">{t("billing.form.university")}</option>
                        </select>
                      </Field>

                      {form.boundType === "faculty" && (
                        <Field label={t("billing.form.university")}>
                          <select
                            value={form.universityId ?? ""}
                            onChange={(e) => setForm((f) => ({ ...f, universityId: Number(e.target.value) || null, boundId: null }))}
                            className={inputClass}
                          >
                            <option value="">—</option>
                            {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        </Field>
                      )}

                      <Field label={form.boundType === "faculty" ? t("billing.form.faculty") : t("billing.form.university")}>
                        <select
                          value={form.boundId ?? ""}
                          onChange={(e) => pickInstitution(institutions.find((i) => i.id === Number(e.target.value)))}
                          className={inputClass}
                          disabled={form.boundType === "faculty" && !form.universityId}
                        >
                          <option value="">—</option>
                          {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                      </Field>

                      <Field label={t("billing.form.plan")}>
                        <select value={form.plan} onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value as DraftForm["plan"] }))} className={inputClass}>
                          <option value="starter">{t("shared.plans.starter")}</option>
                          <option value="pro">{t("shared.plans.pro")}</option>
                          <option value="institution">{t("shared.plans.institution")}</option>
                        </select>
                      </Field>
                      <Field label={t("billing.form.durationDays")}>
                        <input type="number" min={1} value={form.durationDays} onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))} className={inputClass} />
                      </Field>
                    </div>

                    {/* Kupac (poreska polja obavezna za izdavanje) */}
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label={t("billing.form.buyerLegalName")}>
                        <Input value={form.buyerLegalName} onChange={(e) => setForm((f) => ({ ...f, buyerLegalName: e.target.value }))} invalid={showErrors && !form.buyerLegalName.trim()} />
                      </Field>
                      <Field label={t("billing.form.buyerPib")}>
                        <Input
                          value={form.buyerPib}
                          onChange={(e) => setForm((f) => ({ ...f, buyerPib: e.target.value.replace(/\D/g, "") }))}
                          inputMode="numeric"
                          placeholder={t("billing.form.buyerPibPlaceholder")}
                          invalid={showErrors && !form.buyerPib.trim()}
                        />
                      </Field>
                      <Field label={t("billing.form.buyerAddress")}>
                        <Input value={form.buyerAddress} onChange={(e) => setForm((f) => ({ ...f, buyerAddress: e.target.value }))} invalid={showErrors && !form.buyerAddress.trim()} />
                      </Field>
                      <Field label={t("billing.form.buyerCity")}>
                        <Input value={form.buyerCity} onChange={(e) => setForm((f) => ({ ...f, buyerCity: e.target.value }))} />
                      </Field>
                      <Field label={t("billing.form.buyerVatId")}>
                        <Input value={form.buyerVatId} onChange={(e) => setForm((f) => ({ ...f, buyerVatId: e.target.value }))} />
                      </Field>
                      <Field label={t("billing.form.buyerEmail")}>
                        <Input value={form.buyerEmail} onChange={(e) => setForm((f) => ({ ...f, buyerEmail: e.target.value }))} />
                      </Field>
                    </div>
                  </div>
                ),
              },
              {
                id: "lines",
                title: t("billing.form.sectionLines"),
                meta: <span className="text-[11px] text-txt-3">{formatMinor(previewTotal, "RSD")}</span>,
                content: (
                  <div className="space-y-2">
                    {form.lines.map((line, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_80px_120px_auto]">
                          <Input value={line.description} onChange={(e) => setLine(idx, { description: e.target.value })} placeholder={t("billing.form.lineDescription")} />
                          <Input type="number" min={1} value={line.quantity} onChange={(e) => setLine(idx, { quantity: Number(e.target.value) })} placeholder={t("billing.form.quantity")} />
                          {/* Cena se unosi u DINARIMA; payload je u para (minor) → ×100. */}
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={line.unitPriceMinor ? line.unitPriceMinor / 100 : ""}
                            onChange={(e) => setLine(idx, { unitPriceMinor: Math.round(Number(e.target.value) * 100) })}
                            placeholder={t("billing.form.unitPriceMajor")}
                          />
                          <Button variant="ghost" size="sm" icon={<Trash size={14} />} onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }))} disabled={form.lines.length === 1} />
                        </div>
                        {earlyRenewalEligible && line.unitPriceMinor > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<CheckCircle size={12} />}
                            onClick={() => setLine(idx, { unitPriceMinor: applyEarlyRenewalDiscount(line.unitPriceMinor) })}
                          >
                            {t("billing.form.applyDiscount", { percent: EARLY_RENEWAL_DISCOUNT_PERCENT })}
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, emptyLine()] }))}>
                      {t("billing.form.addLine")}
                    </Button>

                    {/* Živi pregled iznosa */}
                    <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
                      <div className="flex justify-between text-txt-3"><span>{t("billing.form.subtotal")}</span><span>{formatMinor(previewSubtotal, "RSD")}</span></div>
                      <div className="flex justify-between text-txt-3"><span>{t("billing.form.vat")}</span><span>{formatMinor(previewVat, "RSD")}</span></div>
                      <div className="flex justify-between text-txt-1 font-semibold"><span>{t("billing.form.total")}</span><span>{formatMinor(previewTotal, "RSD")}</span></div>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </SidePanel>

      {/* Označi plaćeno — unos reference uplate (zamena za window.prompt) */}
      <BaseModal
        isOpen={payModal !== null}
        onClose={() => setPayModal(null)}
        title={t("billing.actions.markPaid")}
        subtitle={t("billing.actions.paymentRefPrompt")}
        icon={<CheckCircle size={18} />}
        size="sm"
      >
        <div className="space-y-4">
          <Field label={t("billing.form.paymentRef")}>
            <Input
              autoFocus
              value={payModal?.ref ?? ""}
              onChange={(e) => setPayModal((m) => (m ? { ...m, ref: e.target.value } : m))}
              placeholder={t("billing.form.paymentRefPlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayModal(null)}>{tc("common.cancel")}</Button>
            <Button
              variant="primary"
              icon={<CheckCircle size={14} />}
              loading={invoices.markPaid.isPending}
              disabled={!payModal?.ref.trim()}
              onClick={() => {
                if (!payModal?.ref.trim()) return;
                invoices.markPaid.mutate({ id: payModal.id, payload: { paymentRef: payModal.ref.trim() } }, {
                  onSuccess: (res) => {
                    setPayModal(null);
                    // Uplata je uspela, ali licenca možda NIJE primenjena — ne prikazuj
                    // lažno "uspešno". "skipped" = faktura bez veze; "failed" = aktivacija pala.
                    if (res.licenseResult === "skipped") {
                      showToast(t("billing.toasts.paidNoLicense"), false);
                    } else if (res.licenseResult === "failed") {
                      showToast(res.message || t("billing.toasts.paidLicenseFailed"), false);
                    } else {
                      showToast(t("billing.toasts.paid"), true);
                    }
                  },
                  onError: (e: unknown) => showToast(extractError(e) ?? t("billing.errors.generic"), false),
                });
              }}
            >
              {t("billing.actions.markPaid")}
            </Button>
          </div>
        </div>
      </BaseModal>

      {/* Storniraj — razlog storniranja (zamena za window.prompt) */}
      <BaseModal
        isOpen={voidModal !== null}
        onClose={() => setVoidModal(null)}
        title={t("billing.actions.void")}
        subtitle={t("billing.actions.voidPrompt")}
        icon={<Ban size={18} />}
        size="sm"
      >
        <div className="space-y-4">
          <Field label={t("billing.form.voidReason")}>
            <Textarea
              autoFocus
              rows={3}
              value={voidModal?.reason ?? ""}
              onChange={(e) => setVoidModal((m) => (m ? { ...m, reason: e.target.value } : m))}
              placeholder={t("billing.form.voidReasonPlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setVoidModal(null)}>{tc("common.cancel")}</Button>
            <Button
              variant="danger"
              icon={<Ban size={14} />}
              loading={invoices.voidInvoice.isPending}
              disabled={!voidModal?.reason.trim()}
              onClick={() => {
                if (!voidModal?.reason.trim()) return;
                invoices.voidInvoice.mutate({ id: voidModal.id, payload: { reason: voidModal.reason.trim() } }, {
                  onSuccess: () => { setVoidModal(null); showToast(t("billing.toasts.voided"), true); },
                  onError: (e: unknown) => showToast(extractError(e) ?? t("billing.errors.generic"), false),
                });
              }}
            >
              {t("billing.actions.void")}
            </Button>
          </div>
        </div>
      </BaseModal>
    </>
  );
}

/** Izvuci poruku greške iz axios/SDK error objekta. */
function extractError(e: unknown): string | null {
  if (e && typeof e === "object") {
    const resp = (e as { response?: { data?: { error?: string; message?: string } } }).response;
    return resp?.data?.error ?? resp?.data?.message ?? (e as { message?: string }).message ?? null;
  }
  return null;
}
