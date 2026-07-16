import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useCreateExamTerm, useUpdateExamTerm } from "../hooks/useExams";

interface ExamTermFormProps {
  subjectId: number;
  /** Term being edited, or `null` for the create form. */
  term: ExamTerm | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold text-txt-3";
const inputCls = "w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300";

export function ExamTermForm({ subjectId, term, isOpen, onDone }: ExamTermFormProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();

  const [name, setName] = useState("");
  const [examAt, setExamAt] = useState("");
  const [location, setLocation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Reset/populate when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setName(term?.name ?? "");
      setExamAt(isoToLocalDatetimeInput(term?.examAt ?? null));
      setLocation(term?.location ?? "");
      setDeadline(isoToLocalDatetimeInput(term?.registrationDeadline ?? null));
      setMaxSeats(term?.maxSeats != null ? String(term.maxSeats) : "");
      setNotes(term?.notes ?? "");
      setError(null);
    }
  }

  const createMutation = useCreateExamTerm(subjectId);
  const updateMutation = useUpdateExamTerm(subjectId);
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    setError(null);
    if (!name.trim()) { setError(t("exams.form.nameRequired")); return; }
    if (!examAt) { setError(t("exams.form.dateRequired")); return; }
    if (deadline && new Date(deadline) >= new Date(examAt)) { setError(t("exams.form.deadlineBeforeExam")); return; }

    const payload = {
      name: name.trim(),
      examAt: localDatetimeToIso(examAt) ?? examAt,
      location,
      registrationDeadline: deadline ? (localDatetimeToIso(deadline) ?? deadline) : null,
      maxSeats: maxSeats ? Number(maxSeats) : null,
      notes,
    };
    const options = {
      onSuccess: () => onDone(true),
      onError: (err: unknown) => setError(resolveApiError(err, t("exams.form.saveError"))),
    };
    if (term) {
      updateMutation.mutate({ termId: term.id, payload }, options);
    } else {
      createMutation.mutate(payload, options);
    }
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={term ? t("exams.form.editTitle") : t("exams.form.title")}
      subtitle={t("exams.form.subtitle")}
      icon={<Icon.Calendar size={18} className="text-primary-300" />}
      closeLabel={t("exams.form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("exams.form.saving") : t("exams.form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("exams.form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <div>
          <label className={labelCls}>{t("exams.form.nameLabel")}</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("exams.form.namePlaceholder")} className={inputCls} maxLength={200} required />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("exams.form.examAtLabel")}</label>
            <input type="datetime-local" value={examAt} onChange={(e) => setExamAt(e.target.value)} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>{t("exams.form.deadlineLabel")}</label>
            <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("exams.form.locationLabel")}</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("exams.form.locationPlaceholder")} className={inputCls} maxLength={200} />
          </div>
          <div>
            <label className={labelCls}>{t("exams.form.maxSeatsLabel")}</label>
            <input type="number" value={maxSeats} onChange={(e) => setMaxSeats(e.target.value)} min={1} max={10000} placeholder={t("exams.form.maxSeatsPlaceholder")} className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t("exams.form.notesLabel")}</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputCls} maxLength={5000} />
        </div>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
