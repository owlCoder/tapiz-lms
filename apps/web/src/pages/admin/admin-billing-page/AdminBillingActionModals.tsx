import { useTranslation } from "react-i18next";
import { Ban, BaseModal, Button, CheckCircle, Input, Textarea, useToast, X } from "@tapizlabs/ui";
import { Field } from "../../../features/admin";
import { useInvoices } from "../../../features/billing";
import { extractError } from "./types";

interface PayModalState { id: number; ref: string }
interface VoidModalState { id: number; reason: string }

interface Props {
  invoices: ReturnType<typeof useInvoices>;
  payModal: PayModalState | null;
  setPayModal: (state: PayModalState | null | ((prev: PayModalState | null) => PayModalState | null)) => void;
  voidModal: VoidModalState | null;
  setVoidModal: (state: VoidModalState | null | ((prev: VoidModalState | null) => VoidModalState | null)) => void;
}

export function AdminBillingActionModals({ invoices, payModal, setPayModal, voidModal, setVoidModal }: Props) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const { showToast } = useToast();

  return (
    <>
      {/* Označi plaćeno - unos reference uplate (zamena za window.prompt) */}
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
            <Button icon={<X size={16} />} variant="secondary" onClick={() => setPayModal(null)}>{tc("common.cancel")}</Button>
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
                    // Uplata je uspela, ali licenca možda NIJE primenjena - ne prikazuj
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

      {/* Storniraj - razlog storniranja (zamena za window.prompt) */}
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
            <Button icon={<X size={16} />} variant="secondary" onClick={() => setVoidModal(null)}>{tc("common.cancel")}</Button>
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
