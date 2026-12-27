import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { EligibilityCondition, ExamTerm } from "@tapizlabs/sdk/exams";
import { BaseModal, Button, Calendar, Check, FieldLabel, FormError, X } from "@tapizlabs/ui";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useSheets } from "../../scoresheet";
import {
  useCreateExamTerm,
  useEligibilityConditions,
  useSetEligibilityConditions,
  useUpdateExamTerm,
} from "../hooks/useExams";
import { ExamEligibilityFields } from "./ExamEligibilityFields";
import type { EditableCondition } from "./examTermForm.types";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface ExamTermFormProps {
  subjectId: number;
  /** Term being edited, or `null` for the create form. */
  term: ExamTerm | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

function seedConditions(data: EligibilityCondition[] | undefined): EditableCondition[] {
  return (data ?? []).map((c) => ({
    sheetId: c.sheetId,
    columnId: c.columnId,
    operator: c.operator,
    thresholdValue: String(c.thresholdValue),
  }));
}

export function ExamTermForm({ subjectId, term, isOpen, onDone }: ExamTermFormProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();

  const [name, setName] = useState("");
  const [examAt, setExamAt] = useState("");
  const [location, setLocation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [notes, setNotes] = useState("");
  const [conditions, setConditions] = useState<EditableCondition[]>([]);
  const [conditionsDirty, setConditionsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Eligibility gates only exist on a saved term (create mode: save first, then edit to add them).
  const { data: sheets = [] } = useSheets(isOpen && term ? subjectId : null);
  const eligibilityQuery = useEligibilityConditions(isOpen && term ? term.id : null);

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
      setConditions(seedConditions(term ? eligibilityQuery.data : undefined));
      setConditionsDirty(false);
      setError(null);
    }
  }

  // Conditions load async while the panel is already open - seed once they arrive,
  // but never clobber rows the assistant has already started editing.
  const eligibilityData = term ? eligibilityQuery.data : undefined;
  const [prevEligibilityData, setPrevEligibilityData] = useState(eligibilityData);
  if (eligibilityData !== prevEligibilityData) {
    setPrevEligibilityData(eligibilityData);
    if (isOpen && !conditionsDirty) setConditions(seedConditions(eligibilityData));
  }

  const createMutation = useCreateExamTerm(subjectId);
  const updateMutation = useUpdateExamTerm(subjectId);
  const eligibilityMutation = useSetEligibilityConditions(term?.id ?? 0);
  const isPending = createMutation.isPending || updateMutation.isPending || eligibilityMutation.isPending;

  const updateCondition = (index: number, patch: Partial<EditableCondition>) => {
    setConditions((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
    setConditionsDirty(true);
  };

  const addCondition = () => {
    setConditions((prev) => [
      ...prev,
      { sheetId: sheets.length === 1 ? sheets[0].id : null, columnId: null, operator: ">=", thresholdValue: "" },
    ]);
    setConditionsDirty(true);
  };

  const removeCondition = (index: number) => {
    setConditions((prev) => prev.filter((_, i) => i !== index));
    setConditionsDirty(true);
  };

  const handleSubmit = () => {
    setError(null);
    if (!name.trim()) { setError(t("exams.form.nameRequired")); return; }
    if (!examAt) { setError(t("exams.form.dateRequired")); return; }
    if (deadline && new Date(deadline) >= new Date(examAt)) { setError(t("exams.form.deadlineBeforeExam")); return; }

    const incomplete = conditions.some(
      (c) => c.sheetId == null || c.columnId == null || c.thresholdValue.trim() === "" || Number.isNaN(Number(c.thresholdValue)),
    );
    if (term && conditionsDirty && incomplete) { setError(t("exams.form.eligibility.invalid")); return; }

    const payload = {
      name: name.trim(),
      examAt: localDatetimeToIso(examAt) ?? examAt,
      location,
      registrationDeadline: deadline ? (localDatetimeToIso(deadline) ?? deadline) : null,
      maxSeats: maxSeats ? Number(maxSeats) : null,
      notes,
    };
    const onError = (err: unknown) => setError(resolveApiError(err, t("exams.form.saveError")));
    if (term) {
      updateMutation.mutate({ termId: term.id, payload }, {
        onSuccess: () => {
          if (!conditionsDirty) { onDone(true); return; }
          eligibilityMutation.mutate(
            {
              conditions: conditions.map((c) => ({
                sheetId: c.sheetId!,
                columnId: c.columnId!,
                operator: c.operator,
                thresholdValue: Number(c.thresholdValue),
              })),
            },
            { onSuccess: () => onDone(true), onError },
          );
        },
        onError,
      });
    } else {
      createMutation.mutate(payload, { onSuccess: () => onDone(true), onError });
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => onDone(false)}
      size="xl"
      icon={<Calendar size={18} />}
      title={term ? t("exams.form.editTitle") : t("exams.form.title")}
      subtitle={t("exams.form.subtitle")}
      footer={(
        <>
          <Button type="button" variant="secondary" icon={<X size={15} />} onClick={() => onDone(false)}>{t("exams.form.cancel")}</Button>
          <Button type="button" icon={<Check size={15} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("exams.form.saving") : t("exams.form.save")}
          </Button>
        </>
      )}
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 text-left">
        <div>
          <FieldLabel htmlFor="exam-name">{t("exams.form.nameLabel")}</FieldLabel>
          <input id="exam-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("exams.form.namePlaceholder")} className="input-field w-full" maxLength={200} required />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <FieldLabel htmlFor="exam-at">{t("exams.form.examAtLabel")}</FieldLabel>
            <DateTimeField id="exam-at" value={examAt} onChange={setExamAt} required />
          </div>
          <div className="min-w-0">
            <FieldLabel htmlFor="exam-deadline">{t("exams.form.deadlineLabel")}</FieldLabel>
            <DateTimeField id="exam-deadline" value={deadline} onChange={setDeadline} defaultTime="23:59" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <FieldLabel htmlFor="exam-location">{t("exams.form.locationLabel")}</FieldLabel>
            <input id="exam-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("exams.form.locationPlaceholder")} className="input-field w-full" maxLength={200} />
          </div>
          <div className="min-w-0">
            <FieldLabel htmlFor="exam-seats">{t("exams.form.maxSeatsLabel")}</FieldLabel>
            <input id="exam-seats" type="number" value={maxSeats} onChange={(e) => setMaxSeats(e.target.value)} min={1} max={10000} placeholder={t("exams.form.maxSeatsPlaceholder")} className="input-field w-full" />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="exam-notes">{t("exams.form.notesLabel")}</FieldLabel>
          <textarea id="exam-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="input-field w-full" maxLength={5000} />
        </div>

        {term && sheets.length > 0 && (
          <ExamEligibilityFields sheets={sheets} conditions={conditions} onChange={updateCondition} onAdd={addCondition} onRemove={removeCondition} />
        )}

        <FormError message={error} />
        {/* The footer button sits outside the form; this keeps Enter working. */}
        <button type="submit" hidden />
      </form>
    </BaseModal>
  );
}
