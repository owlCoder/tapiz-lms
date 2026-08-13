import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../../../shared/queryKeys";
import { bankService } from "@tapizlabs/sdk/knowledge";
import type { QuestionDetailDto } from "../../../../models/QuestionBank";
import {
  createEmptyQuestionForm,
  resolveTrueFalseCorrect,
  TRUE_FALSE_OPTION_TEXT,
  type QuestionFormState,
  type QuestionWithTags,
} from "./types";

const PAGE_SIZE = 5;

interface Params {
  bankId: number;
  subjectId: number;
  autoOpenForm: boolean;
}

export function useQuestionBankDetailManager({ bankId, subjectId, autoOpenForm }: Params) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(autoOpenForm);
  const [editingQuestion, setEditingQuestion] = useState<QuestionWithTags | null>(null);
  const [form, setForm] = useState<QuestionFormState>(createEmptyQuestionForm());
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [confirmDeleteQuestion, setConfirmDeleteQuestion] = useState<QuestionDetailDto | null>(null);
  const [pageState, setPageState] = useState<{ bankId: number; page: number }>({ bankId, page: 1 });
  const page = pageState.bankId === bankId ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ bankId, page: p });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPageState({ bankId, page: 1 });
    }, 600);
    return () => clearTimeout(t);
  }, [searchInput, bankId]);

  const { data: bank, isLoading: bankLoading } = useQuery({
    queryKey: qk.questionBank(bankId),
    queryFn: () => bankService.get(bankId).then((response) => response.data),
  });

  const { data: questionPage, isLoading: questionsLoading } = useQuery({
    queryKey: [...qk.bankQuestions(bankId), page, search],
    queryFn: () => bankService.getQuestions(bankId, page, PAGE_SIZE, search || undefined).then((r) => r.data),
  });

  const { data: bankTags = [] } = useQuery({
    queryKey: qk.bankTags(bankId),
    queryFn: () => bankService.listTags(bankId).then((response) => response.data),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      bankService.addQuestion(bankId, {
        ...form,
        options:
          form.type === "truefalse"
            ? [
                { text: TRUE_FALSE_OPTION_TEXT.true, is_correct: form.trueFalseCorrect === "true" },
                { text: TRUE_FALSE_OPTION_TEXT.false, is_correct: form.trueFalseCorrect === "false" },
              ]
            : form.options,
      }),
    onSuccess: async (response) => {
      if (selectedTagIds.length > 0) {
        await bankService.setQuestionTags(response.data.id, selectedTagIds);
      }
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setShowForm(false);
      setForm(createEmptyQuestionForm());
      setSelectedTagIds([]);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      bankService.updateQuestion(bankId, editingQuestion!.id, {
        ...form,
        options:
          form.type === "truefalse"
            ? [
                { text: TRUE_FALSE_OPTION_TEXT.true, is_correct: form.trueFalseCorrect === "true" },
                { text: TRUE_FALSE_OPTION_TEXT.false, is_correct: form.trueFalseCorrect === "false" },
              ]
            : form.options,
      }),
    onSuccess: async () => {
      if (editingQuestion) {
        await bankService.setQuestionTags(editingQuestion.id, selectedTagIds);
      }
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      setEditingQuestion(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (questionId: number) => bankService.deleteQuestion(bankId, questionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setConfirmDeleteQuestion(null);
    },
  });

  const openEdit = (question: QuestionWithTags) => {
    setEditingQuestion(question);
    setShowForm(false);
    setForm({
      text: question.text,
      type: question.type,
      points: question.points,
      explanation: question.explanation ?? "",
      options: question.options.map((option) => ({
        text: option.text,
        is_correct: option.is_correct,
      })),
      trueFalseCorrect: resolveTrueFalseCorrect(question.options),
    });
    setSelectedTagIds((question.tags ?? []).map((tag) => tag.id));
  };

  const openNew = () => {
    setForm(createEmptyQuestionForm());
    setEditingQuestion(null);
    setShowForm(true);
    setSelectedTagIds([]);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingQuestion(null);
  };

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((currentTagIds) =>
      currentTagIds.includes(tagId)
        ? currentTagIds.filter((currentTagId) => currentTagId !== tagId)
        : [...currentTagIds, tagId]
    );
  };

  const submitQuestion = () => {
    if (editingQuestion) {
      updateMutation.mutate();
      return;
    }
    addMutation.mutate();
  };

  const questions = (questionPage?.data ?? []) as QuestionWithTags[];
  const isFormOpen = showForm || editingQuestion !== null;
  const canSubmitForm = Boolean(
    form.text.trim() &&
      (form.type === "truefalse" ||
        (form.options.length >= 2 && form.options.some((option) => option.is_correct)))
  );
  const isLoading = bankLoading;
  const isQuestionsLoading = questionsLoading;

  return {
    bank,
    isLoading,
    isQuestionsLoading,
    bankTags,
    questions,
    totalQuestions: questionPage?.total ?? bank?.questionCount ?? 0,
    page,
    totalPages: questionPage?.totalPages ?? 1,
    PAGE_SIZE,
    setPage,
    searchInput,
    setSearchInput,
    search,
    isFormOpen,
    canSubmitForm,
    showForm,
    editingQuestion,
    form,
    selectedTagIds,
    confirmDeleteQuestion,
    isSaving: addMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    setForm,
    setConfirmDeleteQuestion,
    openEdit,
    openNew,
    cancelForm,
    toggleTag,
    submitQuestion,
    confirmDelete: (questionId: number) => deleteMutation.mutate(questionId),
  };
}
