import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService, bankService } from "../../services/knowledgeService";
import { scoreSheetService } from "../../../../features/scoresheet/services/scoreSheetService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Checkbox } from "../../../../shared/components/ui/forms/Checkbox";
import { RadioButton } from "../../../../shared/components/ui/forms/RadioButton";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../../shared/components/icons";
import type { QuizSummaryDto, QuizDetailDto } from "../../models/Quiz";
import type { QuestionBankSummaryDto } from "../../models/QuestionBank";
import { QuizResults } from "./QuizResults";

interface Props {
  subjectId: number;
}

const STATUS_COLORS = {
  draft:  "var(--color-txt-4)",
  open:   "var(--color-good)",
  closed: "var(--color-warn)",
};

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function isoLocal(d: string | null) {
  if (!d) return "";
  const dt = new Date(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function SkeletonQuizList() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-3 w-72" />
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const INPUT_STYLE = { background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" };
const LABEL_STYLE = { color: "var(--color-txt-3)" };

type FormMode = "create" | "edit" | "duplicate";

interface QuizFormState {
  title: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: string;
  maxAttempts: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsAfter: "submission" | "closing";
  selectedQuestionIds: number[];
  randomCount: string;
  scoreColumnId: number | null;
  penaltyPercent: string;
}

function emptyForm(): QuizFormState {
  return {
    title: "",
    opensAt: "",
    closesAt: "",
    durationMinutes: "",
    maxAttempts: "1",
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsAfter: "submission",
    selectedQuestionIds: [],
    randomCount: "",
    scoreColumnId: null,
    penaltyPercent: "",
  };
}

function formFromDetail(d: QuizDetailDto, titlePrefix = ""): QuizFormState {
  return {
    title: titlePrefix + d.title,
    opensAt: isoLocal(d.opensAt),
    closesAt: isoLocal(d.closesAt),
    durationMinutes: d.durationMinutes ? String(d.durationMinutes) : "",
    maxAttempts: String(d.maxAttempts),
    shuffleQuestions: d.shuffleQuestions,
    shuffleOptions: d.shuffleOptions,
    showResultsAfter: d.showResultsAfter,
    selectedQuestionIds: d.questionIds ?? [],
    randomCount: "",
    scoreColumnId: d.scoreColumnId ?? null,
    penaltyPercent: d.penaltyPercent != null ? String(d.penaltyPercent) : "",
  };
}

export function QuizList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingQuiz, setEditingQuiz] = useState<QuizDetailDto | null>(null);
  const [form, setForm] = useState<QuizFormState>(emptyForm());
  const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
  const [loadingDupId, setLoadingDupId] = useState<number | null>(null);
  const [viewResultsId, setViewResultsId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<QuizSummaryDto | null>(null);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then(r => r.data),
  });

  const { data: banks = [] } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn: () => bankService.list(subjectId).then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => quizService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) });
      setConfirmDelete(null);
    },
  });

  const openCreate = () => {
    setForm(emptyForm());
    setEditingQuiz(null);
    setFormMode("create");
  };

  const openEdit = async (quiz: QuizSummaryDto) => {
    setLoadingEditId(quiz.id);
    try {
      const detail = await quizService.get(quiz.id).then(r => r.data);
      setEditingQuiz(detail);
      setForm(formFromDetail(detail));
      setFormMode("edit");
    } finally {
      setLoadingEditId(null);
    }
  };

  const openDuplicate = async (quiz: QuizSummaryDto) => {
    setLoadingDupId(quiz.id);
    try {
      const detail = await quizService.get(quiz.id).then(r => r.data);
      setEditingQuiz(null);
      setForm(formFromDetail(detail, "Kopija — "));
      setFormMode("duplicate");
    } finally {
      setLoadingDupId(null);
    }
  };

  const cancelForm = () => {
    setFormMode(null);
    setEditingQuiz(null);
  };

  if (isLoading) return <SkeletonQuizList />;

  if (viewResultsId) {
    const quiz = quizzes.find(q => q.id === viewResultsId);
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" icon={<Icon.ChevronLeft size={13} />} onClick={() => setViewResultsId(null)}>
          {t("quiz.allQuizzes")}
        </Button>
        {quiz && <QuizResults quizId={viewResultsId} quizTitle={quiz.title} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          {t("quiz.allQuizzes")} ({quizzes.length})
        </h3>
        {!formMode && (
          <Button icon={<Icon.Plus size={15} />} onClick={openCreate}>
            {t("quiz.new")}
          </Button>
        )}
      </div>

      {formMode && (
        <QuizInlineForm
          mode={formMode}
          subjectId={subjectId}
          banks={banks}
          form={form}
          setForm={setForm}
          editingQuiz={editingQuiz}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) });
            cancelForm();
          }}
          onCancel={cancelForm}
        />
      )}

      {quizzes.length === 0 && !formMode ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.CheckSquare size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("quiz.emptyAssistant")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {quizzes.map(quiz => (
            <div
              key={quiz.id}
              className="px-4 py-3"
              style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{quiz.title}</p>
                    <span
                      className="text-[10px] font-mono px-1.5 py-0.5"
                      style={{
                        color: STATUS_COLORS[quiz.status],
                        border: `1px solid ${STATUS_COLORS[quiz.status]}`,
                        background: `${STATUS_COLORS[quiz.status]}14`,
                      }}
                    >
                      {t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--color-txt-4)" }}>
                    <span>{t("quiz.questions", { count: quiz.questionCount })}</span>
                    <span>{t("quiz.maxAttempts", { count: quiz.maxAttempts })}</span>
                    {quiz.durationMinutes && <span>{t("quiz.duration", { minutes: quiz.durationMinutes })}</span>}
                    <span>Od: {formatDate(quiz.opensAt)}</span>
                    <span>Do: {formatDate(quiz.closesAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="xs"
                    variant="info"
                    icon={<Icon.BarChart size={12} />}
                    onClick={() => setViewResultsId(quiz.id)}
                    title={t("quiz.results")}
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.Edit size={12} />}
                    loading={loadingEditId === quiz.id}
                    onClick={() => openEdit(quiz)}
                    title={t("quiz.edit")}
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.Copy size={12} />}
                    loading={loadingDupId === quiz.id}
                    onClick={() => openDuplicate(quiz)}
                    title={t("quiz.duplicate")}
                  />
                  <Button
                    size="xs"
                    variant="outline-danger"
                    icon={<Icon.Trash size={12} />}
                    onClick={() => setConfirmDelete(quiz)}
                    title={t("quiz.delete")}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("quiz.deleteTitle")}
          description={t("quiz.deleteDesc", { name: confirmDelete.title })}
          confirmLabel={t("quiz.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

interface NewScoreColumnFormProps {
  sheets: { id: number; name: string }[];
  onCreated: (columnId: number) => void;
  onCancel: () => void;
}

function NewScoreColumnForm({ sheets, onCreated, onCancel }: NewScoreColumnFormProps) {
  const { t } = useTranslation("knowledge");
  const [sheetId, setSheetId] = useState<number | null>(sheets[0]?.id ?? null);
  const [name, setName] = useState("");
  const [max, setMax] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!sheetId || !name.trim()) return;
    setCreating(true);
    try {
      const res = await scoreSheetService.addColumn(sheetId, name.trim(), "number", max ? parseFloat(max) : null);
      onCreated(res.data.id);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-2 pl-4" style={{ borderLeft: "2px solid rgba(94,231,255,0.3)" }}>
      <div className="flex gap-2 flex-wrap">
        {sheets.map(s => (
          <button
            key={s.id}
            type="button"
            className="px-2 py-0.5 text-xs"
            style={{
              background: sheetId === s.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
              border: `1px solid ${sheetId === s.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
              color: sheetId === s.id ? "var(--color-primary-300)" : "var(--color-txt-3)",
            }}
            onClick={() => setSheetId(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={t("quiz.columnName")}
          className="flex-1 px-2 py-1 text-xs outline-none"
          style={INPUT_STYLE}
        />
        <input
          type="number"
          min={0}
          value={max}
          onChange={e => setMax(e.target.value)}
          placeholder={t("quiz.columnMax")}
          className="w-20 px-2 py-1 text-xs outline-none"
          style={INPUT_STYLE}
        />
        <Button size="xs" icon={<Icon.Check size={11} />} disabled={!name.trim() || !sheetId} loading={creating} onClick={handleCreate}>
          {t("quiz.createColumn")}
        </Button>
        <Button size="xs" variant="ghost" icon={<Icon.X size={11} />} onClick={onCancel}>
          {t("quiz.cancel")}
        </Button>
      </div>
    </div>
  );
}

function QuizInlineForm({
  mode, subjectId, banks, form, setForm, editingQuiz, onCreated, onCancel,
}: {
  mode: FormMode;
  subjectId: number;
  banks: QuestionBankSummaryDto[];
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  editingQuiz: QuizDetailDto | null;
  onCreated: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation("knowledge");
  const [selectedBankId, setSelectedBankId] = useState<number | null>(banks[0]?.id ?? null);
  const [showNewColForm, setShowNewColForm] = useState(false);

  const { data: bankDetail } = useQuery({
    queryKey: qk.questionBank(selectedBankId ?? 0),
    queryFn: () => bankService.get(selectedBankId!).then(r => r.data),
    enabled: !!selectedBankId,
  });

  const { data: sheets = [] } = useQuery({
    queryKey: ["scoreSheets", subjectId],
    queryFn: () => scoreSheetService.list(subjectId).then(r => r.data),
  });

  const allColumns = useMemo(
    () => sheets.flatMap(s => (s.columns ?? []).filter(c => c.type === "number").map(c => ({ ...c, sheetName: s.name, sheetId: s.id }))),
    [sheets],
  );

  const createMutation = useMutation({
    mutationFn: () => quizService.create(subjectId, {
      title: form.title,
      questionIds: form.selectedQuestionIds,
      opensAt: form.opensAt,
      closesAt: form.closesAt,
      durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes) : undefined,
      maxAttempts: parseInt(form.maxAttempts),
      shuffleQuestions: form.shuffleQuestions,
      shuffleOptions: form.shuffleOptions,
      showResultsAfter: form.showResultsAfter,
      scoreColumnId: form.scoreColumnId ?? undefined,
      penaltyPercent: form.penaltyPercent ? parseFloat(form.penaltyPercent) : undefined,
    }),
    onSuccess: onCreated,
  });

  const updateMutation = useMutation({
    mutationFn: () => quizService.update(editingQuiz!.id, {
      title: form.title,
      opensAt: form.opensAt || null,
      closesAt: form.closesAt || null,
      durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes) : null,
      maxAttempts: parseInt(form.maxAttempts),
      shuffleQuestions: form.shuffleQuestions,
      shuffleOptions: form.shuffleOptions,
      showResultsAfter: form.showResultsAfter,
      questionIds: form.selectedQuestionIds.length > 0 ? form.selectedQuestionIds : undefined,
      scoreColumnId: form.scoreColumnId,
      penaltyPercent: form.penaltyPercent ? parseFloat(form.penaltyPercent) : null,
    }),
    onSuccess: onCreated,
  });

  const allQuestionsInBank = bankDetail?.questions ?? [];

  const toggleQuestion = (id: number) => {
    setForm(f => ({
      ...f,
      selectedQuestionIds: f.selectedQuestionIds.includes(id)
        ? f.selectedQuestionIds.filter(q => q !== id)
        : [...f.selectedQuestionIds, id],
    }));
  };

  const selectRandom = () => {
    const n = parseInt(form.randomCount);
    if (!n || n <= 0 || !allQuestionsInBank.length) return;
    const shuffled = [...allQuestionsInBank].sort(() => Math.random() - 0.5);
    setForm(f => ({ ...f, selectedQuestionIds: shuffled.slice(0, n).map(q => q.id) }));
  };

  const canSubmit = form.title.trim() && form.opensAt && form.closesAt && (mode === "edit" || form.selectedQuestionIds.length > 0);
  const isPending = createMutation.isPending || updateMutation.isPending;

  const titleLabel = mode === "edit" ? t("quiz.editTitle") : mode === "duplicate" ? t("quiz.duplicateTitle") : t("quiz.newTitle");

  return (
    <div
      className="p-4 space-y-4 animate-fade-in-up"
      style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex items-center justify-center w-8 h-8 shrink-0"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
        >
          <Icon.CheckSquare size={14} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{titleLabel}</p>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>{t("quiz.titleLabel")}</label>
        <input
          autoFocus
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          className="w-full px-3 py-2 text-sm outline-none"
          style={INPUT_STYLE}
          placeholder={t("quiz.titlePlaceholder")}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>
            {t("quiz.opensAt")} <span style={{ color: "var(--color-danger)" }}>*</span>
          </label>
          <input type="datetime-local" value={form.opensAt} onChange={e => setForm(f => ({ ...f, opensAt: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={{ ...INPUT_STYLE, borderColor: !form.opensAt ? "var(--color-danger)" : "var(--color-border-hi)" }} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>
            {t("quiz.closesAt")} <span style={{ color: "var(--color-danger)" }}>*</span>
          </label>
          <input type="datetime-local" value={form.closesAt} onChange={e => setForm(f => ({ ...f, closesAt: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={{ ...INPUT_STYLE, borderColor: !form.closesAt ? "var(--color-danger)" : "var(--color-border-hi)" }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>{t("quiz.durationLabel")}</label>
          <input type="number" min={1} value={form.durationMinutes}
            onChange={e => setForm(f => ({ ...f, durationMinutes: e.target.value }))}
            placeholder={t("quiz.durationPlaceholder")}
            className="w-full px-3 py-2 text-sm outline-none" style={INPUT_STYLE} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>{t("quiz.maxAttemptsLabel")}</label>
          <input type="number" min={1} value={form.maxAttempts}
            onChange={e => setForm(f => ({ ...f, maxAttempts: e.target.value }))}
            className="w-full px-3 py-2 text-sm outline-none" style={INPUT_STYLE} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>
            {t("quiz.penaltyLabel")} <span style={{ color: "var(--color-txt-4)", fontWeight: "normal", textTransform: "none" }}>(%)</span>
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            value={form.penaltyPercent}
            onChange={e => setForm(f => ({ ...f, penaltyPercent: e.target.value }))}
            placeholder={t("quiz.penaltyPlaceholder")}
            className="w-full px-3 py-2 text-sm outline-none"
            style={INPUT_STYLE}
          />
        </div>
      </div>

      <div className="flex gap-4">
        <Checkbox
          label={t("quiz.shuffleQuestions")}
          checked={form.shuffleQuestions}
          onChange={e => setForm(f => ({ ...f, shuffleQuestions: e.target.checked }))}
        />
        <Checkbox
          label={t("quiz.shuffleOptions")}
          checked={form.shuffleOptions}
          onChange={e => setForm(f => ({ ...f, shuffleOptions: e.target.checked }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>{t("quiz.resultsVisible")}</label>
        <div className="flex gap-2">
          {(["submission", "closing"] as const).map(v => (
            <button
              key={v}
              type="button"
              onClick={() => setForm(f => ({ ...f, showResultsAfter: v }))}
              className="px-3 py-1.5 text-xs"
              style={{
                background: form.showResultsAfter === v ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                border: `1px solid ${form.showResultsAfter === v ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                color: form.showResultsAfter === v ? "var(--color-primary-300)" : "var(--color-txt-3)",
              }}
            >
              {v === "submission" ? t("quiz.afterSubmission") : t("quiz.afterClosing")}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={LABEL_STYLE}>
          {t("quiz.bankQuestions")}{" "}
          {mode === "edit" && (
            <span style={{ color: "var(--color-txt-4)", fontWeight: "normal", textTransform: "none" }}>
              {t("quiz.editedSelected", { count: form.selectedQuestionIds.length })}
            </span>
          )}
        </label>

        {banks.length > 1 && (
          <div className="flex gap-2 flex-wrap mb-3">
            {banks.map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBankId(b.id)}
                className="px-2 py-1 text-xs"
                style={{
                  background: selectedBankId === b.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                  border: `1px solid ${selectedBankId === b.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                  color: selectedBankId === b.id ? "var(--color-primary-300)" : "var(--color-txt-3)",
                }}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}

        {banks.length === 0 && (
          <p className="text-xs py-3 text-center" style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}>
            {t("quiz.noBanks")}
          </p>
        )}

        {allQuestionsInBank.length > 0 && (
          <>
            <div className="flex gap-2 items-center mb-2">
              <input
                type="number"
                min={1}
                max={allQuestionsInBank.length}
                value={form.randomCount}
                onChange={e => setForm(f => ({ ...f, randomCount: e.target.value }))}
                placeholder="N"
                className="w-16 px-2 py-1 text-xs outline-none"
                style={INPUT_STYLE}
              />
              <Button size="xs" variant="ghost" icon={<Icon.Refresh size={11} />} onClick={selectRandom}>{t("quiz.randomDraw")}</Button>
              <Button size="xs" variant="ghost" icon={<Icon.Check size={11} />}
                onClick={() => setForm(f => ({ ...f, selectedQuestionIds: allQuestionsInBank.map(q => q.id) }))}>
                {t("quiz.selectAll")}
              </Button>
              <Button size="xs" variant="ghost" icon={<Icon.X size={11} />}
                onClick={() => setForm(f => ({ ...f, selectedQuestionIds: [] }))}>
                {t("quiz.clearAll")}
              </Button>
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {allQuestionsInBank.map(q => {
                const selected = form.selectedQuestionIds.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className="flex items-start gap-2 px-3 py-2 cursor-pointer"
                    style={{
                      background: selected ? "rgba(94,231,255,0.06)" : "var(--color-ink-400)",
                      border: `1px solid ${selected ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                    }}
                  >
                    <Checkbox checked={selected} onChange={() => toggleQuestion(q.id)} />
                    <span className="text-xs" style={{ color: "var(--color-txt-2)" }}>
                      {q.text.length > 80 ? q.text.slice(0, 80) + "…" : q.text}
                      <span className="ml-1" style={{ color: "var(--color-txt-4)" }}>({q.points} bod.)</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--color-txt-4)" }}>
              {t("quiz.selectedCount", { selected: form.selectedQuestionIds.length, total: allQuestionsInBank.length })}
            </p>
          </>
        )}
      </div>

      {/* Score column picker */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={LABEL_STYLE}>
          {t("quiz.scoreColumn")} <span style={{ color: "var(--color-txt-4)", fontWeight: "normal", textTransform: "none" }}>{t("quiz.scoreColumnOptional")}</span>
        </label>
        {sheets.length === 0 ? (
          <p className="text-xs py-2" style={{ color: "var(--color-txt-4)" }}>{t("quiz.noSheets")}</p>
        ) : (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {/* None option */}
            <RadioButton
              name="scoreCol"
              label={t("quiz.noScoreColumn")}
              checked={form.scoreColumnId === null}
              onChange={() => { setForm(f => ({ ...f, scoreColumnId: null })); setShowNewColForm(false); }}
              size="sm"
            />
            {/* Existing number columns */}
            {allColumns.map(c => {
              const name = c.name.length > 12 ? c.name.slice(0, 12) + "…" : c.name;
              const sheet = c.sheetName.length > 10 ? c.sheetName.slice(0, 10) + "…" : c.sheetName;
              const maxPts = c.maxPoints != null ? ` (${c.maxPoints})` : "";
              return (
                <RadioButton
                  key={c.id}
                  name="scoreCol"
                  checked={form.scoreColumnId === c.id}
                  onChange={() => { setForm(f => ({ ...f, scoreColumnId: c.id })); setShowNewColForm(false); }}
                  size="sm"
                  label={`${name} — ${sheet}${maxPts}`}
                />
              );
            })}
            {/* Create new column */}
            {!showNewColForm ? (
              <button
                type="button"
                className="flex items-center gap-1.5 text-xs"
                style={{ color: "var(--color-primary-300)" }}
                onClick={() => setShowNewColForm(true)}
              >
                <Icon.Plus size={11} /> {t("quiz.newColumn")}
              </button>
            ) : (
              <NewScoreColumnForm
                sheets={sheets}
                onCreated={columnId => { setForm(f => ({ ...f, scoreColumnId: columnId })); setShowNewColForm(false); }}
                onCancel={() => setShowNewColForm(false)}
              />
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
        <Button
          size="sm"
          icon={<Icon.Check size={13} />}
          disabled={!canSubmit}
          loading={isPending}
          onClick={() => mode === "edit" ? updateMutation.mutate() : createMutation.mutate()}
        >
          {mode === "edit" ? t("quiz.saveChanges") : t("quiz.createQuiz")}
        </Button>
        <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onCancel} disabled={isPending}>
          {t("quiz.cancel")}
        </Button>
      </div>
    </div>
  );
}
