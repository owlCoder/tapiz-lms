import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CompareOp, EligibilityCondition, ExamTerm } from "@tapizlabs/sdk/exams";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useSheets } from "../../scoresheet";
import {
  useCreateExamTerm,
  useEligibilityConditions,
  useSetEligibilityConditions,
  useUpdateExamTerm,
} from "../hooks/useExams";

interface ExamTermFormProps {
  subjectId: number;
  /** Term being edited, or `null` for the create form. */
  term: ExamTerm | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

/** Row being edited — ids/threshold stay unset/string until the assistant fills them in. */
interface EditableCondition {
  sheetId: number | null;
  columnId: number | null;
  operator: CompareOp;
  thresholdValue: string;
}

/** Most common gate (`>=`) first; same vocabulary as the scoresheet formula engine. */
const OPERATORS: readonly CompareOp[] = [">=", ">", "<=", "<", "==", "!="];

function seedConditions(data: EligibilityCondition[] | undefined): EditableCondition[] {
  return (data ?? []).map((c) => ({
    sheetId: c.sheetId,
    columnId: c.columnId,
    operator: c.operator,
    thresholdValue: String(c.thresholdValue),
  }));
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

  // Conditions load async while the panel is already open — seed once they arrive,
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

  const columnsForSheet = (sheetId: number | null) =>
    [...(sheets.find((s) => s.id === sheetId)?.columns ?? [])]
      .filter((c) => c.type !== "text")
      .sort((a, b) => a.position - b.position);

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

        {term && sheets.length > 0 && (
          <div>
            <label className={labelCls}>{t("exams.form.eligibility.sectionTitle")}</label>
            <p className="mb-2 text-xs text-txt-4">{t("exams.form.eligibility.hint")}</p>
            <div className="space-y-1.5">
              {conditions.map((cond, index) => (
                <div key={index} className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-ink-300 p-2.5">
                  {sheets.length > 1 && (
                    <div className="min-w-32 flex-1">
                      <label className={labelCls}>{t("exams.form.eligibility.sheetLabel")}</label>
                      <select
                        value={cond.sheetId ?? ""}
                        onChange={(e) => updateCondition(index, {
                          sheetId: e.target.value ? Number(e.target.value) : null,
                          columnId: null,
                        })}
                        className={inputCls}
                      >
                        <option value="">—</option>
                        {sheets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="min-w-32 flex-1">
                    <label className={labelCls}>{t("exams.form.eligibility.columnLabel")}</label>
                    <select
                      value={cond.columnId ?? ""}
                      onChange={(e) => updateCondition(index, { columnId: e.target.value ? Number(e.target.value) : null })}
                      className={inputCls}
                    >
                      <option value="">—</option>
                      {columnsForSheet(cond.sheetId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="w-18">
                    <label className={labelCls}>{t("exams.form.eligibility.operatorLabel")}</label>
                    <select
                      value={cond.operator}
                      onChange={(e) => updateCondition(index, { operator: e.target.value as CompareOp })}
                      className={inputCls}
                    >
                      {OPERATORS.map((op) => <option key={op} value={op}>{op}</option>)}
                    </select>
                  </div>
                  <div className="w-20">
                    <label className={labelCls}>{t("exams.form.eligibility.thresholdLabel")}</label>
                    <input
                      type="number"
                      value={cond.thresholdValue}
                      onChange={(e) => updateCondition(index, { thresholdValue: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCondition(index)}
                    aria-label={t("exams.form.eligibility.removeCondition")}
                    title={t("exams.form.eligibility.removeCondition")}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-txt-3 transition-colors hover:bg-ink-200 hover:text-warn"
                  >
                    <Icon.Trash size={14} />
                  </button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="secondary"
              icon={<Icon.Plus size={14} />}
              onClick={addCondition}
              className="mt-2"
            >
              {t("exams.form.eligibility.addCondition")}
            </Button>
          </div>
        )}

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
