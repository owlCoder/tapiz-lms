import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, InfoBanner, Plus, Receipt } from "@tapizlabs/ui";
import { AdminSearchInput, useUniversities, useFacultiesByUniversity } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import {
  AdminBillingActionModals, AdminBillingDraftPanel, AdminBillingInvoiceTable, useAdminBillingForm,
} from "./admin-billing-page";
import { extractError } from "./admin-billing-page/types";

export default function AdminBillingPage() {
  const { t } = useTranslation("admin");
  const billing = useAdminBillingForm();
  const { invoices, form, showToast, openCreate, openEdit } = billing;
  const [search, setSearch] = useState("");
  const [payModal, setPayModal] = useState<{ id: number; ref: string } | null>(null);
  const [voidModal, setVoidModal] = useState<{ id: number; reason: string } | null>(null);

  const { data: universities = [] } = useUniversities();
  const { data: allFaculties = [] } = useFacultiesByUniversity(form.boundType === "faculty" ? form.universityId : null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices.data ?? [];
    return (invoices.data ?? []).filter((i) =>
      [i.number, i.buyerLegalName, i.buyerName, i.status].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [invoices.data, search]);

  const institutions = form.boundType === "faculty" ? allFaculties : universities;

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
          aside={<InfoBanner text={t("billing.info")} />}
        />

        {/* Lista */}
        <section>
          <SectionHeader num="01" title={t("billing.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput value={search} onChange={setSearch} placeholder={t("billing.searchPlaceholder")} width={380} />
          </div>
          <AdminBillingInvoiceTable
            rows={rows}
            isLoading={invoices.isLoading}
            onEdit={(id) => { void openEdit(id); }}
            onIssue={(id) => invoices.issue.mutate(id, {
              onSuccess: () => showToast(t("billing.toasts.issued"), true),
              onError: (e: unknown) => showToast(extractError(e) ?? t("billing.errors.generic"), false),
            })}
            onMarkPaid={(id) => setPayModal({ id, ref: "" })}
            onDownload={(id, number) => invoices.downloadPdf(id, number)}
            onVoid={(id) => setVoidModal({ id, reason: "" })}
          />
        </section>
      </div>

      <AdminBillingDraftPanel billing={billing} universities={universities} institutions={institutions} />

      <AdminBillingActionModals
        invoices={invoices}
        payModal={payModal}
        setPayModal={setPayModal}
        voidModal={voidModal}
        setVoidModal={setVoidModal}
      />
    </>
  );
}

