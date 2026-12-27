import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { materialService } from "@tapizlabs/sdk/materials";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { BaseModal, Book, Button, Check, FormError, Input, Textarea, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { CheckMark } from "../../../shared/components/ui/CheckMark";
import { Stepper } from "../../../shared/components/ui/Stepper";
import { useApiError } from "../../../shared/hooks/useApiError";
import { qk } from "../../../shared/queryKeys";
import { useCreateSyllabusWeek, useUpdateSyllabusWeek } from "../hooks/useSyllabus";

interface SyllabusWeekDialogProps {
  subjectId: number;
  /** Week being changed, or `null` for a new one. */
  week: SyllabusWeek | null;
  suggestedWeekNumber: number;
  onClose: () => void;
  onSaved: () => void;
}

export function SyllabusWeekDialog({ subjectId, week, suggestedWeekNumber, onClose, onSaved }: SyllabusWeekDialogProps) {
  const { t } = useNamespace("subjects");
  const { resolveApiError } = useApiError();
  const [weekNumber, setWeekNumber] = useState(week?.weekNumber ?? suggestedWeekNumber);
  const [title, setTitle] = useState(week?.title ?? "");
  const [description, setDescription] = useState(week?.description ?? "");
  const [materialIds, setMaterialIds] = useState<number[]>(week?.materialIds ?? []);
  const [error, setError] = useState<string | null>(null);
  const { data: materials = [] } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((r) => r.data),
  });
  const create = useCreateSyllabusWeek(subjectId);
  const update = useUpdateSyllabusWeek(subjectId);
  const saving = create.isPending || update.isPending;

  const toggle = (id: number) => setMaterialIds((ids) => (ids.includes(id) ? ids.filter((m) => m !== id) : [...ids, id]));

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (saving) return;
    if (!title.trim()) { setError(t("syllabus.form.titleRequired")); return; }
    setError(null);
    const payload = { weekNumber, title: title.trim(), description, materialIds };
    try {
      if (week) await update.mutateAsync({ weekId: week.id, payload });
      else await create.mutateAsync(payload);
      onSaved();
    } catch (failure) {
      setError(resolveApiError(failure, t("syllabus.form.saveError")));
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      closeOnBackdrop={false}
      icon={<Book size={18} />}
      title={t(week ? "syllabus.form.editTitle" : "syllabus.form.title")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("syllabus.form.cancel")}</Button>
          <Button variant="primary" icon={<Check size={15} />} loading={saving} onClick={() => void submit()}>{t("syllabus.form.save")}</Button>
        </>
      )}
    >
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
        <FormError message={error} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-txt-1">{t("syllabus.form.weekLabel")}</span>
          <Stepper label={t("syllabus.form.weekLabel")} value={weekNumber} min={1} max={52} decreaseLabel={t("form.less")} increaseLabel={t("form.more")} onChange={setWeekNumber} />
        </div>
        <div>
          <label className="label" htmlFor="week-title">{t("syllabus.form.titleLabel")}</label>
          <Input id="week-title" autoFocus value={title} maxLength={200} placeholder={t("syllabus.form.titlePlaceholder")} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="week-description">{t("syllabus.form.descriptionLabel")}</label>
          <Textarea id="week-description" rows={3} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
        {materials.length > 0 && (
          <div>
            <p className="label" id="week-materials">{t("syllabus.form.materialsLabel")} <span className="font-mono">{materialIds.length}/{materials.length}</span></p>
            <ul aria-labelledby="week-materials" className="max-h-48 overflow-y-auto rounded-xl border border-border">
              {materials.map((material) => {
                const picked = materialIds.includes(material.id);
                return (
                  <li key={material.id} className="border-t border-border first:border-t-0">
                    <button type="button" role="checkbox" aria-checked={picked} onClick={() => toggle(material.id)} className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left ${picked ? "bg-ink-300" : "hover:bg-(--tapiz-bg-soft)"}`}>
                      <CheckMark checked={picked} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-txt-1">{material.title}</span>
                        {material.folder && <span className="block truncate text-xs text-txt-3">{material.folder}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <button type="submit" hidden />
      </form>
    </BaseModal>
  );
}
