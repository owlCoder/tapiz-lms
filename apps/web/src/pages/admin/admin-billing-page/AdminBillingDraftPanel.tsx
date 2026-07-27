import { useTranslation } from "react-i18next";
import { Accordion, Ban, Button, CheckCircle, FormError, Gear, Input, Plus, Select, SidePanel, Trash } from "@tapizlabs/ui";
import { Field, InfoBanner, adminInputClass as inputClass } from "../../../features/admin";
import { formatMinor } from "../../../features/billing";
import { EARLY_RENEWAL_DISCOUNT_PERCENT, applyEarlyRenewalDiscount } from "@tapizlabs/sdk/license";
import type { DraftForm, Institution } from "./types";
import type { useAdminBillingForm } from "./useAdminBillingForm";

interface Props {
  billing: ReturnType<typeof useAdminBillingForm>;
  universities: Institution[];
  institutions: Institution[];
}

export function AdminBillingDraftPanel({ billing, universities, institutions }: Props) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const {
    form, setForm, formError, showErrors, editTarget, openSections, toggleSection,
    earlyRenewalEligible, setLine, pickInstitution, buyerComplete, closePanel, saveDraft,
    savePending, previewSubtotal, previewVat, previewTotal,
  } = billing;

  return (
    <SidePanel
      isOpen={editTarget !== null}
      onClose={closePanel}
      title={editTarget === "new" ? t("billing.form.titleNew") : t("billing.form.titleEdit")}
      subtitle={editTarget === "new" ? t("billing.form.subtitleNew") : t("billing.form.subtitleEdit")}
      icon={<Gear size={18} />}
      width="lg"
      closeLabel={tc("common.cancel")}
      showCloseButton={false}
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
                      <Select
                        value={form.boundType}
                        onChange={(e) => setForm((f) => ({ ...f, boundType: e.target.value as DraftForm["boundType"], universityId: null, boundId: null }))}
                        className={inputClass}
                      >
                        <option value="faculty">{t("billing.form.faculty")}</option>
                        <option value="university">{t("billing.form.university")}</option>
                      </Select>
                    </Field>

                    {form.boundType === "faculty" && (
                      <Field label={t("billing.form.university")}>
                        <Select
                          value={form.universityId ?? ""}
                          onChange={(e) => setForm((f) => ({ ...f, universityId: Number(e.target.value) || null, boundId: null }))}
                          className={inputClass}
                        >
                          <option value="">-</option>
                          {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </Select>
                      </Field>
                    )}

                    <Field label={form.boundType === "faculty" ? t("billing.form.faculty") : t("billing.form.university")}>
                      <Select
                        value={form.boundId ?? ""}
                        onChange={(e) => pickInstitution(institutions.find((i) => i.id === Number(e.target.value)))}
                        className={inputClass}
                        disabled={form.boundType === "faculty" && !form.universityId}
                      >
                        <option value="">-</option>
                        {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                      </Select>
                    </Field>

                    <Field label={t("billing.form.plan")}>
                      <Select value={form.plan} onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value as DraftForm["plan"] }))} className={inputClass}>
                        <option value="starter">{t("shared.plans.starter")}</option>
                        <option value="pro">{t("shared.plans.pro")}</option>
                        <option value="institution">{t("shared.plans.institution")}</option>
                      </Select>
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
              meta: <span className="text-2xs text-txt-3">{formatMinor(previewTotal, "RSD")}</span>,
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
                  <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, { description: "", quantity: 1, unitPriceMinor: 0 }] }))}>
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
  );
}
