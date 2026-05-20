import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService, bankService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../../shared/components/icons";
import type { QuizSummaryDto, QuizDetailDto } from "../../models/Quiz";
import { QuizResults } from "./QuizResults";
import { SkeletonQuizList } from "./SkeletonQuizList";
import { QuizInlineForm } from "./QuizInlineForm";
import type { FormMode, QuizFormState } from "./QuizInlineForm";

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
                  <Button size="xs" variant="info" icon={<Icon.BarChart size={12} />} onClick={() => setViewResultsId(quiz.id)} title={t("quiz.results")} />
                  <Button size="xs" variant="ghost" icon={<Icon.Edit size={12} />} loading={loadingEditId === quiz.id} onClick={() => openEdit(quiz)} title={t("quiz.edit")} />
                  <Button size="xs" variant="ghost" icon={<Icon.Copy size={12} />} loading={loadingDupId === quiz.id} onClick={() => openDuplicate(quiz)} title={t("quiz.duplicate")} />
                  <Button size="xs" variant="outline-danger" icon={<Icon.Trash size={12} />} onClick={() => setConfirmDelete(quiz)} title={t("quiz.delete")} />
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
