import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@tapizlabs/ui";
import { useInvoices } from "../../../features/billing";
import { useLicenses } from "../../../features/license";
import { isEarlyRenewalEligible } from "@tapizlabs/sdk/license";
import { DraftForm, Institution, emptyDraft, emptyLine, extractError } from "./types";

export function useAdminBillingForm() {
  const { t } = useTranslation("admin");
  const invoices = useInvoices();
  const { showToast } = useToast();
  const [form, setForm] = useState<DraftForm>(emptyDraft());
  const [formError, setFormError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  // Panel forme: null = zatvoreno, "new" = kreiranje, broj = izmena tog nacrta.
  const [editTarget, setEditTarget] = useState<"new" | number | null>(null);
  // Collapsible sekcije forme; kreće otvorena "buyer", auto-prelazi na "lines" kad je kupac popunjen.
  const [openSections, setOpenSections] = useState<string[]>(["buyer"]);
  const toggleSection = (id: string) =>
    setOpenSections((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));

  const licenses = useLicenses();

  // Postojeća licenca vezana za izabranu instituciju - koristi se samo za prikaz
  // popusta za ranu obnovu; nije obavezna (nova institucija još nema licencu).
  const boundLicense = useMemo(
    () => (licenses.data ?? []).find((l) => l.boundType === form.boundType && l.boundId === form.boundId) ?? null,
    [licenses.data, form.boundType, form.boundId],
  );
  const earlyRenewalEligible = !!boundLicense && isEarlyRenewalEligible(boundLicense);

  const setLine = (idx: number, patch: Partial<DraftForm["lines"][number]>) =>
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

  // Poreska polja obavezna za izdavanje - validiramo u formi, ne tek pri issue.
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

  const savePending = invoices.createDraft.isPending || invoices.updateDraft.isPending;

  // Živi pregled iznosa (PDV 20% na zbir osnovica - kao backend money helper).
  const previewSubtotal = form.lines.reduce((s, l) => s + l.quantity * l.unitPriceMinor, 0);
  const previewVat = Math.round((previewSubtotal * 2000) / 10000);
  const previewTotal = previewSubtotal + previewVat;

  return {
    invoices,
    showToast,
    form, setForm,
    formError,
    showErrors,
    editTarget,
    openSections, toggleSection,
    earlyRenewalEligible,
    setLine,
    pickInstitution,
    buyerComplete,
    openCreate,
    openEdit,
    closePanel,
    saveDraft,
    savePending,
    previewSubtotal, previewVat, previewTotal,
  };
}
