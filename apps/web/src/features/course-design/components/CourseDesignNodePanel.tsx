import { useState } from "react";
import type { CourseDesignNode, CourseDesignPlan } from "@tapizlabs/sdk/course-design";
import { Button, Calendar, Check, FormError, InfoBanner, Input, SidePanel, Surface, Switch, X } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

interface Props { node: CourseDesignNode | null; plan: CourseDesignPlan; saving: boolean; error: string | null; onClose: () => void; onSave: (plan: CourseDesignPlan) => void }

export function CourseDesignNodePanel({ node, plan, saving, error, onClose, onSave }: Props) {
  if (!node) return null;
  return <CourseDesignNodeForm key={`${node.key}-${node.planned.availableFrom ?? ""}-${node.planned.availableUntil ?? ""}-${node.plannedEstimatedMinutes}`} node={node} plan={plan} saving={saving} error={error} onClose={onClose} onSave={onSave} />;
}

function CourseDesignNodeForm({ node, plan, saving, error, onClose, onSave }: Omit<Props, "node"> & { node: CourseDesignNode }) {
  const { t } = useTranslation("courseDesign");
  const [from, setFrom] = useState(() => toLocal(node.planned.availableFrom));
  const [until, setUntil] = useState(() => toLocal(node.planned.availableUntil));
  const [minutes, setMinutes] = useState(() => String(node.plannedEstimatedMinutes));
  const [manualEstimate, setManualEstimate] = useState(() => plan.estimates.some((entry) => entry.nodeKey === node.key));
  const submit = () => {
    const parsed = Number(minutes);
    if (from && until && from >= until) return;
    if (manualEstimate && (!Number.isInteger(parsed) || parsed < 0 || parsed > 10_080)) return;
    const scheduleChanges = plan.scheduleChanges.filter((entry) => entry.nodeKey !== node.key);
    if (node.kind !== "syllabus") {
      const change: CourseDesignPlan["scheduleChanges"][number] = { nodeKey: node.key };
      const fromIso = from ? new Date(from).toISOString() : null;
      const untilIso = until ? new Date(until).toISOString() : null;
      if (fromIso !== node.current.availableFrom) change.availableFrom = fromIso;
      if (untilIso !== node.current.availableUntil) change.availableUntil = untilIso;
      if (change.availableFrom !== undefined || change.availableUntil !== undefined) scheduleChanges.push(change);
    }
    const estimates = plan.estimates.filter((entry) => entry.nodeKey !== node.key);
    if (manualEstimate) estimates.push({ nodeKey: node.key, minutes: parsed });
    onSave({ ...plan, estimates, scheduleChanges });
  };
  return <SidePanel isOpen onClose={onClose} title={node.title} subtitle={t(`kinds.${node.kind}`)} icon={<Calendar size={18} />} width="md" closeLabel={t("actions.close")} footer={<div className="flex gap-2"><Button fullWidth icon={<Check size={15} />} loading={saving} onClick={submit}>{t("actions.saveDraft")}</Button><Button fullWidth variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("actions.cancel")}</Button></div>}>
    <div className="space-y-5">
      <InfoBanner text={t("editor.info")} />
      {node.kind !== "syllabus" && <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5 text-xs font-semibold text-txt-3"><span>{t("editor.availableFrom")}</span><Input className="w-full" type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label className="space-y-1.5 text-xs font-semibold text-txt-3"><span>{t("editor.availableUntil")}</span><Input className="w-full" type="datetime-local" value={until} min={from || undefined} onChange={(event) => setUntil(event.target.value)} invalid={Boolean(from && until && from >= until)} /></label></div>}
      <Surface variant="muted" radius="lg" padding="md"><Switch checked={manualEstimate} onChange={setManualEstimate} label={t("editor.manualEstimate")} description={t("editor.manualEstimateDescription")} />{manualEstimate && <label className="mt-4 block space-y-1.5 text-xs font-semibold text-txt-3"><span>{t("editor.minutes")}</span><Input className="w-full" type="number" min={0} max={10080} value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>}</Surface>
      <FormError message={from && until && from >= until ? t("editor.invalidWindow") : error} />
    </div>
  </SidePanel>;
}

function toLocal(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
