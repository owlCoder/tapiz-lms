import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { materialService } from "@tapizlabs/sdk/materials";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useCreateSyllabusWeek, useUpdateSyllabusWeek } from "../hooks/useSyllabus";

interface SyllabusWeekFormProps {
  subjectId: number;
  /** Week being edited, or `null` for the create form. */
  week: SyllabusWeek | null;
  /** Suggested week number for a new entry (max existing + 1). */
  suggestedWeekNumber: number;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold text-txt-3";
const inputCls = "w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300";

export function SyllabusWeekForm({ subjectId, week, suggestedWeekNumber, isOpen, onDone }: SyllabusWeekFormProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();

  const [weekNumber, setWeekNumber] = useState("1");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [materialIds, setMaterialIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data: materials = [] } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((r) => r.data),
    enabled: isOpen,
  });

  // Reset/populate when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setWeekNumber(String(week?.weekNumber ?? suggestedWeekNumber));
      setTitle(week?.title ?? "");
      setDescription(week?.description ?? "");
      setMaterialIds(week?.materialIds ?? []);
      setError(null);
    }
  }

  const createMutation = useCreateSyllabusWeek(subjectId);
  const updateMutation = useUpdateSyllabusWeek(subjectId);
  const isPending = createMutation.isPending || updateMutation.isPending;

  const toggleMaterial = (id: number) => {
    setMaterialIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  };

  const handleSubmit = () => {
    setError(null);
    const n = Number(weekNumber);
    if (!Number.isInteger(n) || n < 1 || n > 52) { setError(t("syllabus.form.weekInvalid")); return; }
    if (!title.trim()) { setError(t("syllabus.form.titleRequired")); return; }

    const payload = { weekNumber: n, title: title.trim(), description, materialIds };
    const options = {
      onSuccess: () => onDone(true),
      onError: (err: unknown) => setError(resolveApiError(err, t("syllabus.form.saveError"))),
    };
    if (week) {
      updateMutation.mutate({ weekId: week.id, payload }, options);
    } else {
      createMutation.mutate(payload, options);
    }
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={week ? t("syllabus.form.editTitle") : t("syllabus.form.title")}
      subtitle={t("syllabus.form.subtitle")}
      icon={<Icon.Book size={18} className="text-primary-300" />}
      closeLabel={t("syllabus.form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("syllabus.form.saving") : t("syllabus.form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("syllabus.form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>{t("syllabus.form.weekLabel")}</label>
            <input type="number" min={1} max={52} value={weekNumber} onChange={(e) => setWeekNumber(e.target.value)} className={inputCls} required />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t("syllabus.form.titleLabel")}</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("syllabus.form.titlePlaceholder")} className={inputCls} maxLength={200} required />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t("syllabus.form.descriptionLabel")}</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputCls} maxLength={5000} />
        </div>

        {materials.length > 0 && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0 block">{t("syllabus.form.materialsLabel")}</label>
              <span className="text-[11px] font-semibold text-txt-4">
                {materialIds.length}/{materials.length}
              </span>
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {materials.map((m) => {
                const isSelected = materialIds.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                      isSelected ? "border-primary-300/40 bg-ink-200" : "border-border bg-ink-300 hover:bg-ink-200"
                    }`}
                  >
                    <Icon.Checkbox checked={isSelected} onChange={() => toggleMaterial(m.id)} size="md" />
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-primary-300)_14%,var(--color-ink-100))]">
                      <Icon.FileText size={14} className="text-primary-300" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-txt-1">{m.title}</p>
                      {m.folder && <p className="truncate text-xs text-txt-3">{m.folder}</p>}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
