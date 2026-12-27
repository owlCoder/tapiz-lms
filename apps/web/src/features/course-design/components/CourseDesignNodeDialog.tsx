import { useState } from "react";
import type { CourseDesignNode, CourseDesignPlan } from "@tapizlabs/sdk/course-design";
import { BaseModal, Button, Calendar, Check, FormError, Input, Switch, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface CourseDesignNodeDialogProps {
  node: CourseDesignNode;
  plan: CourseDesignPlan;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (plan: CourseDesignPlan) => void;
}

/** `datetime-local` wants local time without a zone. */
function toLocal(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function CourseDesignNodeDialog({ node, plan, saving, error, onClose, onSave }: CourseDesignNodeDialogProps) {
  const { t } = useNamespace("courseDesign");
  const [from, setFrom] = useState(() => toLocal(node.planned.availableFrom));
  const [until, setUntil] = useState(() => toLocal(node.planned.availableUntil));
  const [minutes, setMinutes] = useState(() => String(node.plannedEstimatedMinutes));
  const [manualEstimate, setManualEstimate] = useState(() => plan.estimates.some((entry) => entry.nodeKey === node.key));
  const badWindow = Boolean(from && until && from >= until);

  const submit = () => {
    const parsed = Number(minutes);
    if (badWindow) return;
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

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="md"
      closeOnBackdrop={false}
      icon={<Calendar size={18} />}
      title={node.title}
      subtitle={t(`kinds.${node.kind}`)}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("actions.cancel")}</Button>
          <Button variant="primary" icon={<Check size={15} />} loading={saving} disabled={badWindow} onClick={submit}>{t("actions.saveDraft")}</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <p className="text-sm text-txt-3">{t("editor.info")}</p>
        {node.kind !== "syllabus" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("editor.availableFrom")}</span>
              <DateTimeField className="w-full" value={from} onChange={setFrom} />
            </label>
            <label className="block">
              <span className="label">{t("editor.availableUntil")}</span>
              <DateTimeField className="w-full" value={until} min={from || undefined} onChange={setUntil} invalid={badWindow} defaultTime="23:59" />
            </label>
          </div>
        )}
        <Switch checked={manualEstimate} onChange={setManualEstimate} label={t("editor.manualEstimate")} description={t("editor.manualEstimateDescription")} />
        {manualEstimate && (
          <label className="block">
            <span className="label">{t("editor.minutes")}</span>
            <Input className="w-full" type="number" min={0} max={10080} value={minutes} onChange={(event) => setMinutes(event.target.value)} />
          </label>
        )}
        <FormError message={badWindow ? t("editor.invalidWindow") : error} />
      </div>
    </BaseModal>
  );
}
