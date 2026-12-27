import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../../../shared/queryKeys";
import { bankService, quizService } from "@tapizlabs/sdk/knowledge";
import { isoToLocalDatetimeInput } from "../../../../../../utils/date";
import type { QuizDetailDto, QuizSummaryDto } from "../../../../models/Quiz";
import type { FormMode, QuizFormState } from "../quiz-inline-form";

function createEmptyForm(): QuizFormState {
  return {
    title: "",
    opensAt: "",
    closesAt: "",
    durationMinutes: "",
    maxAttempts: "1",
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsAfter: "submission",
    showDetailedResults: true,
    selectedQuestionIds: [],
    randomCount: "",
    drawCount: "",
    scoreColumnId: null,
    penaltyPercent: "",
    drawMode: "fixed",
    drawBankId: null,
    drawTagIds: [],
    isPractice: false,
    lockdownMode: false,
  };
}

function formFromDetail(detail: QuizDetailDto, titlePrefix = ""): QuizFormState {
  return {
    title: titlePrefix + detail.title,
    opensAt: isoToLocalDatetimeInput(detail.opensAt),
    closesAt: isoToLocalDatetimeInput(detail.closesAt),
    durationMinutes: detail.durationMinutes ? String(detail.durationMinutes) : "",
    maxAttempts: String(detail.maxAttempts),
    shuffleQuestions: detail.shuffleQuestions,
    shuffleOptions: detail.shuffleOptions,
    showResultsAfter: detail.showResultsAfter,
    showDetailedResults: detail.showDetailedResults,
    selectedQuestionIds: detail.questionIds ?? [],
    randomCount: "",
    drawCount: detail.drawCount != null ? String(detail.drawCount) : "",
    scoreColumnId: detail.scoreColumnId ?? null,
    penaltyPercent: detail.penaltyPercent != null ? String(detail.penaltyPercent) : "",
    drawMode: detail.drawMode,
    drawBankId: detail.drawBankId,
    drawTagIds: detail.drawTagIds ?? [],
    isPractice: detail.isPractice ?? false,
    lockdownMode: detail.lockdownMode ?? false,
  };
}

const PAGE_SIZE = 10;

interface Params {
  subjectId: number;
  duplicatePrefix: string;
}

export function useQuizListManager({ subjectId, duplicatePrefix }: Params) {
  const qc = useQueryClient();
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingQuiz, setEditingQuiz] = useState<QuizDetailDto | null>(null);
  const [form, setForm] = useState<QuizFormState>(createEmptyForm());
  const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
  const [loadingDupId, setLoadingDupId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<QuizSummaryDto | null>(null);
  const [pageState, setPageState] = useState<{ subjectId: number; page: number }>({ subjectId, page: 1 });
  const page = pageState.subjectId === subjectId ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ subjectId, page: p });

  const { data: quizPage, isLoading } = useQuery({
    queryKey: [...qk.quizzes(subjectId), page],
    queryFn: () => quizService.list(subjectId, page, PAGE_SIZE).then((r) => r.data),
  });

  const { data: banks = [] } = useQuery({
    queryKey: qk.questionBanks(subjectId),
    queryFn: () => bankService.list(subjectId, 1, 100).then((r) => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => quizService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) });
      setConfirmDelete(null);
      setSelectedId(null);
    },
  });

  const openCreate = () => {
    setForm(createEmptyForm());
    setEditingQuiz(null);
    setFormMode("create");
  };

  const openEdit = async (quiz: QuizSummaryDto) => {
    setLoadingEditId(quiz.id);
    try {
      const detail = await quizService.get(quiz.id).then((response) => response.data);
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
      const detail = await quizService.get(quiz.id).then((response) => response.data);
      setEditingQuiz(null);
      setForm(formFromDetail(detail, duplicatePrefix));
      setFormMode("duplicate");
    } finally {
      setLoadingDupId(null);
    }
  };

  const cancelForm = () => {
    setFormMode(null);
    setEditingQuiz(null);
  };

  const handleCreated = () => {
    qc.invalidateQueries({ queryKey: qk.quizzes(subjectId) });
    cancelForm();
  };

  return {
    quizzes: quizPage?.data ?? [],
    totalQuizzes: quizPage?.total ?? 0,
    page,
    totalPages: quizPage?.totalPages ?? 1,
    PAGE_SIZE,
    setPage,
    banks,
    isLoading,
    formMode,
    editingQuiz,
    form,
    loadingEditId,
    loadingDupId,
    selectedId,
    confirmDelete,
    deletePending: deleteMutation.isPending,
    setForm,
    setSelectedId,
    setConfirmDelete,
    openCreate,
    openEdit,
    openDuplicate,
    cancelForm,
    handleCreated,
    confirmDeleteQuiz: (id: number) => deleteMutation.mutate(id),
  };
}
