import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../../shared/queryKeys";
import { useScoreColumnOptions } from "../../../../../scoresheet";
import { bankService, quizService } from "@tapizlabs/sdk/knowledge";
import { localDatetimeToIso } from "../../../../../../utils/date";
import type { QuestionTagDto } from "../../../../models/QuestionBank";
import type { QuizInlineFormProps } from "./types";

export function useQuizInlineFormManager({
  mode,
  subjectId,
  banks,
  form,
  setForm,
  editingQuiz,
  onCreated,
}: Pick<QuizInlineFormProps, "mode" | "subjectId" | "banks" | "form" | "setForm" | "editingQuiz" | "onCreated">) {
  // Derived, not frozen at mount: `banks` is [] while its query loads, so seeding state from
  // `banks[0]` once left the selection permanently null for subjects with a single bank — and the
  // bank picker only renders when there are 2+, so there was no way to recover.
  const [explicitBankId, setSelectedBankId] = useState<number | null>(null);
  const selectedBankId = explicitBankId ?? banks[0]?.id ?? null;
  const [showNewColumnForm, setShowNewColumnForm] = useState(false);
  const [showTagDistribution, setShowTagDistribution] = useState(false);
  const [tagDistribution, setTagDistribution] = useState<Record<number, string>>({});

  const { data: bankDetail } = useQuery({
    queryKey: qk.questionBank(selectedBankId ?? 0),
    queryFn: () => bankService.get(selectedBankId!).then((response) => response.data),
    enabled: !!selectedBankId,
  });

  const { data: bankTags = [] } = useQuery<QuestionTagDto[]>({
    queryKey: qk.bankTags(selectedBankId ?? 0),
    queryFn: () => bankService.listTags(selectedBankId!).then((response) => response.data),
    enabled: !!selectedBankId,
  });

  const { sheets, scoreColumns } = useScoreColumnOptions(subjectId);

  const createMutation = useMutation({
    mutationFn: () =>
      quizService.create(subjectId, {
        title: form.title,
        questionIds: form.drawMode === "bank" ? undefined : form.selectedQuestionIds,
        opensAt: localDatetimeToIso(form.opensAt)!,
        closesAt: localDatetimeToIso(form.closesAt)!,
        durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes, 10) : undefined,
        maxAttempts: parseInt(form.maxAttempts, 10),
        shuffleQuestions: form.shuffleQuestions,
        shuffleOptions: form.shuffleOptions,
        showResultsAfter: form.showResultsAfter,
        showDetailedResults: form.showDetailedResults,
        scoreColumnId: form.scoreColumnId ?? undefined,
        penaltyPercent: form.penaltyPercent ? parseFloat(form.penaltyPercent) : undefined,
        drawCount: form.drawCount ? parseInt(form.drawCount, 10) : undefined,
        drawMode: form.drawMode,
        drawBankId: form.drawMode === "bank" ? form.drawBankId : undefined,
        drawTagIds: form.drawMode === "bank" ? form.drawTagIds : undefined,
        isPractice: form.isPractice,
        lockdownMode: form.lockdownMode,
      }),
    onSuccess: () => {
      onCreated();
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      quizService.update(editingQuiz!.id, {
        title: form.title,
        opensAt: localDatetimeToIso(form.opensAt),
        closesAt: localDatetimeToIso(form.closesAt),
        durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes, 10) : null,
        maxAttempts: parseInt(form.maxAttempts, 10),
        shuffleQuestions: form.shuffleQuestions,
        shuffleOptions: form.shuffleOptions,
        showResultsAfter: form.showResultsAfter,
        showDetailedResults: form.showDetailedResults,
        questionIds:
          form.drawMode === "bank" ? undefined : form.selectedQuestionIds.length > 0 ? form.selectedQuestionIds : undefined,
        scoreColumnId: form.scoreColumnId,
        penaltyPercent: form.penaltyPercent ? parseFloat(form.penaltyPercent) : null,
        drawCount: form.drawCount ? parseInt(form.drawCount, 10) : null,
        drawMode: form.drawMode,
        drawBankId: form.drawMode === "bank" ? form.drawBankId : null,
        drawTagIds: form.drawMode === "bank" ? form.drawTagIds : null,
        isPractice: form.isPractice,
        lockdownMode: form.lockdownMode,
      }),
    onSuccess: () => {
      onCreated();
    },
  });

  const allQuestionsInBank = bankDetail?.questions ?? [];

  const canSubmit =
    Boolean(form.title.trim()) &&
    Boolean(form.opensAt) &&
    Boolean(form.closesAt) &&
    (mode === "edit" ||
      (form.drawMode === "bank" ? Boolean(form.drawBankId) : form.selectedQuestionIds.length > 0));
  const isPending = createMutation.isPending || updateMutation.isPending;

  const toggleQuestion = (questionId: number) => {
    setForm((currentForm) => ({
      ...currentForm,
      selectedQuestionIds: currentForm.selectedQuestionIds.includes(questionId)
        ? currentForm.selectedQuestionIds.filter((id) => id !== questionId)
        : [...currentForm.selectedQuestionIds, questionId],
    }));
  };

  const selectRandom = () => {
    const requestedCount = parseInt(form.randomCount, 10);
    if (!requestedCount || requestedCount <= 0 || allQuestionsInBank.length === 0) return;
    const shuffled = [...allQuestionsInBank].sort(() => Math.random() - 0.5);
    setForm((currentForm) => ({
      ...currentForm,
      selectedQuestionIds: shuffled.slice(0, requestedCount).map((question) => question.id),
    }));
  };

  const selectAllQuestions = () => {
    setForm((currentForm) => ({
      ...currentForm,
      selectedQuestionIds: allQuestionsInBank.map((question) => question.id),
    }));
  };

  const clearSelectedQuestions = () => {
    setForm((currentForm) => ({ ...currentForm, selectedQuestionIds: [] }));
  };

  const drawByTagDistribution = async () => {
    if (!selectedBankId) return;
    const distribution = bankTags
      .map((tag) => ({
        tagId: tag.id,
        count: parseInt(tagDistribution[tag.id] ?? "0", 10) || 0,
      }))
      .filter((item) => item.count > 0);
    if (distribution.length === 0) return;

    const response = await bankService.drawByDistribution(selectedBankId, distribution);
    setForm((currentForm) => ({
      ...currentForm,
      selectedQuestionIds: response.data.map((question) => question.id),
    }));
  };

  const submit = () => {
    if (mode === "edit") {
      updateMutation.mutate();
      return;
    }
    createMutation.mutate();
  };

  return {
    selectedBankId,
    setSelectedBankId,
    showNewColumnForm,
    setShowNewColumnForm,
    showTagDistribution,
    setShowTagDistribution,
    tagDistribution,
    setTagDistribution,
    bankTags,
    sheets,
    scoreColumns,
    allQuestionsInBank,
    canSubmit,
    isPending,
    toggleQuestion,
    selectRandom,
    selectAllQuestions,
    clearSelectedQuestions,
    drawByTagDistribution,
    submit,
  };
}
