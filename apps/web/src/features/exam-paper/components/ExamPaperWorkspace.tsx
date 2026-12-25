import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { examService, type ExamPaperDifficulty } from "@tapizlabs/sdk/exams";
import { bankService } from "@tapizlabs/sdk/knowledge";
import {
  Badge,
  Button,
  Calendar,
  Check,
  ChevronRight,
  Combobox,
  Edit,
  EmptyState,
  FileText,
  FormError,
  Input,
  Lock,
  Pagination,
  Plus,
  SegmentedTabs,
  Surface,
  Trash,
} from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { useToast } from "../../../shared/hooks/useToast";
import {
  useCreateExamPaperPackage,
  useExamPaperPackage,
  useExamPaperPackages,
  useFinalizeExamPaperPackage,
} from "../hooks/useExamPaper";
import { AssessmentBlueprintSummary } from "./AssessmentBlueprintSummary";
import {
  QuestionMetadataPanel,
  type QuestionMetadata,
} from "./QuestionMetadataPanel";

export interface ExamPaperWorkspaceLabels {
  title: string;
  subtitle: string;
  packageTitle: string;
  packageTitlePlaceholder: string;
  questionBank: string;
  variants: string;
  questions: string;
  questionSearch: string;
  selectedCount: (count: number) => string;
  questionType: Record<"single" | "multiple" | "truefalse", string>;
  points: string;
  noSearchResults: string;
  previous: string;
  next: string;
  create: string;
  finalize: string;
  draft: string;
  finalized: string;
  emptyPackages: string;
  emptyQuestions: string;
  blueprint: string;
  createSuccess: string;
  createError: string;
  finalizeSuccess: string;
  finalizeError: string;
  packageMeta: (questionCount: number, variantCount: number) => string;
  setupTitle: string;
  setupDescription: string;
  examTerm: string;
  noExamTerm: string;
  seed: string;
  seedPlaceholder: string;
  seedHint: string;
  catalogTitle: string;
  catalogDescription: string;
  availableCount: (count: number) => string;
  selectedTitle: string;
  selectedDescription: string;
  selectedEmpty: string;
  selectedPoints: (points: number) => string;
  editMetadata: string;
  removeQuestion: string;
  metadataConfigured: string;
  packagesTitle: string;
  packagesDescription: string;
  selectPackage: string;
  requiredTitle: string;
  requiredBank: string;
  requiredQuestions: string;
  metadataTitle: string;
  metadataSubtitle: string;
  outcomePlaceholder: string;
  topicPlaceholder: string;
  save: string;
  cancel: string;
  blueprintLabels: {
    outcomes: string;
    topics: string;
    difficulty: string;
    outcome: string;
    topic: string;
    questions: string;
    points: string;
    unspecified: string;
    summary: (questionCount: number, points: number) => string;
    difficulties: Record<ExamPaperDifficulty, string>;
  };
}

interface ExamPaperWorkspaceProps {
  subjectId: number;
  labels: ExamPaperWorkspaceLabels;
}

interface SelectedQuestion {
  id: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  metadata: QuestionMetadata;
}

const EMPTY_METADATA: QuestionMetadata = {
  outcome: "",
  topic: "",
  difficulty: "unspecified",
};

function hasMetadata(metadata: QuestionMetadata) {
  return Boolean(
    metadata.outcome.trim() ||
    metadata.topic.trim() ||
    metadata.difficulty !== "unspecified",
  );
}

export function ExamPaperWorkspace({
  subjectId,
  labels,
}: ExamPaperWorkspaceProps) {
  const { showToast } = useToast();
  const { data: banksPage } = useQuery({
    queryKey: ["knowledge", "banks", subjectId, "exam-paper"],
    queryFn: () =>
      bankService.list(subjectId, 1, 100).then((response) => response.data),
  });
  const { data: examTerms = [] } = useQuery({
    queryKey: ["exams", "terms", subjectId, "exam-paper"],
    queryFn: () =>
      examService.listTerms(subjectId).then((response) => response.data),
  });
  const banks = banksPage?.data ?? [];
  const [bankId, setBankId] = useState<number | null>(null);
  const [examTermId, setExamTermId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [seed, setSeed] = useState("");
  const [variantCount, setVariantCount] = useState("2");
  const [selectedQuestions, setSelectedQuestions] = useState<
    SelectedQuestion[]
  >([]);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(
    null,
  );
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(
    null,
  );
  const [questionPage, setQuestionPage] = useState(1);
  const [questionSearchInput, setQuestionSearchInput] = useState("");
  const [questionSearch, setQuestionSearch] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const effectiveBankId = bankId ?? banks[0]?.id ?? null;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setQuestionSearch(questionSearchInput.trim());
      setQuestionPage(1);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [questionSearchInput]);

  const {
    data: questionResult,
    isLoading: questionsLoading,
    isFetching: questionsFetching,
  } = useQuery({
    queryKey: [
      "knowledge",
      "bank-questions",
      effectiveBankId,
      questionPage,
      questionSearch,
      "exam-paper",
    ],
    queryFn: () =>
      bankService
        .getQuestions(
          effectiveBankId!,
          questionPage,
          20,
          questionSearch || undefined,
        )
        .then((response) => response.data),
    enabled: effectiveBankId !== null,
  });
  const { data: packages = [], isLoading: packagesLoading } =
    useExamPaperPackages(subjectId);
  const activePackageId = selectedPackageId ?? packages[0]?.id ?? null;
  const { data: selectedPackage } = useExamPaperPackage(activePackageId);
  const createPackage = useCreateExamPaperPackage(subjectId);
  const finalizePackage = useFinalizeExamPaperPackage(subjectId);
  const questions = questionResult?.data ?? [];
  const selectedQuestionIds = useMemo(
    () => new Set(selectedQuestions.map((question) => question.id)),
    [selectedQuestions],
  );
  const selectedPoints = useMemo(
    () => selectedQuestions.reduce((sum, question) => sum + question.points, 0),
    [selectedQuestions],
  );
  const editingQuestion =
    selectedQuestions.find((question) => question.id === editingQuestionId) ??
    null;

  const toggleQuestion = (question: {
    id: number;
    text: string;
    type: SelectedQuestion["type"];
    points: number;
  }) => {
    setValidationError(null);
    setSelectedQuestions((current) =>
      current.some((selected) => selected.id === question.id)
        ? current.filter((selected) => selected.id !== question.id)
        : [...current, { ...question, metadata: { ...EMPTY_METADATA } }],
    );
  };

  const handleBankChange = (value: string) => {
    setBankId(Number(value) || null);
    setSelectedQuestions([]);
    setQuestionPage(1);
    setQuestionSearchInput("");
    setQuestionSearch("");
    setValidationError(null);
  };

  const handleCreate = () => {
    if (!title.trim()) {
      setValidationError(labels.requiredTitle);
      return;
    }
    if (!effectiveBankId) {
      setValidationError(labels.requiredBank);
      return;
    }
    if (selectedQuestions.length === 0) {
      setValidationError(labels.requiredQuestions);
      return;
    }
    setValidationError(null);
    createPackage.mutate(
      {
        title: title.trim(),
        examTermId,
        bankId: effectiveBankId,
        variantCount: Number(variantCount),
        seed: seed.trim() || undefined,
        questions: selectedQuestions.map((question) => ({
          questionId: question.id,
          outcome: question.metadata.outcome.trim() || null,
          topic: question.metadata.topic.trim() || null,
          difficulty: question.metadata.difficulty,
        })),
      },
      {
        onSuccess: (response) => {
          setTitle("");
          setSeed("");
          setExamTermId(null);
          setSelectedQuestions([]);
          setSelectedPackageId(response.data.id);
          showToast(labels.createSuccess, true);
        },
        onError: () => showToast(labels.createError, false),
      },
    );
  };

  const handleFinalize = () => {
    if (!selectedPackage || selectedPackage.status !== "draft") return;
    finalizePackage.mutate(selectedPackage.id, {
      onSuccess: () => showToast(labels.finalizeSuccess, true),
      onError: () => showToast(labels.finalizeError, false),
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-txt-1">{labels.title}</h2>
        <p className="mt-1 text-sm text-txt-3">{labels.subtitle}</p>
      </div>

      <Surface padding="md" className="space-y-5 overflow-hidden">
        <div className="flex items-start gap-3 border-b border-border/50 pb-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl tapiz-icon-tile">
            <FileText size={18} />
          </span>
          <div>
            <h3 className="text-base font-semibold text-txt-1">
              {labels.setupTitle}
            </h3>
            <p className="mt-0.5 text-sm text-txt-3">
              {labels.setupDescription}
            </p>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[1.25fr_1fr_0.75fr]">
          <label className="block text-xs font-semibold text-txt-2">
            {labels.packageTitle}
            <Input
              className="mt-1.5"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setValidationError(null);
              }}
              placeholder={labels.packageTitlePlaceholder}
            />
          </label>
          <label className="block text-xs font-semibold text-txt-2">
            {labels.examTerm}
            <Combobox
              className="mt-1.5"
              value={examTermId ? String(examTermId) : ""}
              options={examTerms.map((term) => ({
                value: String(term.id),
                label: term.name,
                description: new Date(term.examAt).toLocaleDateString(),
              }))}
              placeholder={labels.noExamTerm}
              onChange={(event) =>
                setExamTermId(Number(event.target.value) || null)
              }
            />
          </label>
          <div className="text-xs font-semibold text-txt-2">
            {labels.variants}
            <SegmentedTabs
              className="mt-1.5 w-full"
              size="sm"
              activeId={variantCount}
              onChange={setVariantCount}
              items={[1, 2, 3, 4, 5].map((count) => ({
                id: String(count),
                label: String(count),
              }))}
            />
          </div>
          <label className="block text-xs font-semibold text-txt-2">
            {labels.questionBank}
            <Combobox
              className="mt-1.5"
              value={effectiveBankId ? String(effectiveBankId) : ""}
              options={banks.map((bank) => ({
                value: String(bank.id),
                label: bank.name,
                description: labels.availableCount(bank.questionCount),
              }))}
              placeholder={labels.questionBank}
              onChange={(event) => handleBankChange(event.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-txt-2 lg:col-span-1 xl:col-span-2">
            {labels.seed}
            <Input
              className="mt-1.5"
              value={seed}
              onChange={(event) => setSeed(event.target.value)}
              placeholder={labels.seedPlaceholder}
            />
            <span className="mt-1 block font-normal text-txt-3">
              {labels.seedHint}
            </span>
          </label>
        </div>
      </Surface>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <Surface padding="md" className="min-w-0">
          <div className="flex flex-col gap-3 border-b border-border/50 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-txt-1">
                {labels.catalogTitle}
              </h3>
              <p className="mt-0.5 text-sm text-txt-3">
                {labels.catalogDescription}
              </p>
            </div>
            <Badge variant="muted">
              {labels.availableCount(questionResult?.total ?? 0)}
            </Badge>
          </div>
          <SearchInput
            value={questionSearchInput}
            onChange={setQuestionSearchInput}
            placeholder={labels.questionSearch}
            aria-label={labels.questionSearch}
            clearable
            wrapperClassName="my-4 w-full"
          />
          {questionsLoading ? (
            <div className="space-y-2" aria-busy="true">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-[74px] animate-pulse rounded-xl bg-ink-300"
                />
              ))}
            </div>
          ) : questions.length ? (
            <div className="space-y-3" aria-busy={questionsFetching}>
              <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                {questions.map((question) => {
                  const selected = selectedQuestionIds.has(question.id);
                  return (
                    <Button
                      key={question.id}
                      type="button"
                      variant="ghost"
                      fullWidth
                      aria-pressed={selected}
                      onClick={() => toggleQuestion(question)}
                      className={`flex h-auto items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${selected ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "border-border/55 bg-ink-200 hover:bg-ink-300"}`}
                    >
                      <span
                        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${selected ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "border border-border text-transparent"}`}
                        aria-hidden="true"
                      >
                        <Check size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium leading-5 text-txt-1">
                          {question.text}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-txt-3">
                          <Badge variant="muted">
                            {labels.questionType[question.type]}
                          </Badge>
                          <span>
                            {question.points} {labels.points}
                          </span>
                          <span>#{question.id}</span>
                        </span>
                      </span>
                    </Button>
                  );
                })}
              </div>
              {questionResult && questionResult.totalPages > 1 ? (
                <Pagination
                  page={questionResult.page}
                  totalPages={questionResult.totalPages}
                  totalItems={questionResult.total}
                  pageSize={questionResult.limit}
                  onChange={setQuestionPage}
                  labels={{ prev: labels.previous, next: labels.next }}
                />
              ) : null}
            </div>
          ) : questionSearch ? (
            <TableEmptyState
              surface={false}
              size="compact"
              glyph="knowledge"
              message={labels.noSearchResults}
            />
          ) : (
            <TableEmptyState
              surface={false}
              size="compact"
              glyph="knowledge"
              message={labels.emptyQuestions}
            />
          )}
        </Surface>

        <Surface padding="md" className="space-y-4 lg:sticky lg:top-4">
          <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-4">
            <div>
              <h3 className="text-base font-semibold text-txt-1">
                {labels.selectedTitle}
              </h3>
              <p className="mt-0.5 text-sm text-txt-3">
                {labels.selectedDescription}
              </p>
            </div>
            <Badge
              variant={selectedQuestions.length ? "info" : "muted"}
              className="shrink-0 whitespace-nowrap"
            >
              {labels.selectedCount(selectedQuestions.length)}
            </Badge>
          </div>
          {selectedQuestions.length ? (
            <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
              {selectedQuestions.map((question, index) => (
                <div
                  key={question.id}
                  className="rounded-xl border border-border/55 bg-ink-300/45 p-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-selected-soft) text-xs font-semibold text-txt-1">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium leading-5 text-txt-1">
                        {question.text}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            hasMetadata(question.metadata) ? "info" : "muted"
                          }
                        >
                          {hasMetadata(question.metadata)
                            ? labels.metadataConfigured
                            : labels.blueprintLabels.unspecified}
                        </Badge>
                        <span className="text-xs text-txt-3">
                          {question.points} {labels.points}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-border/45 pt-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      icon={<Edit size={12} />}
                      onClick={() => setEditingQuestionId(question.id)}
                    >
                      {labels.editMetadata}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      icon={<Trash size={12} />}
                      onClick={() => toggleQuestion(question)}
                    >
                      {labels.removeQuestion}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState glyph="knowledge" message={labels.selectedEmpty} />
          )}
          <div className="flex items-center justify-between rounded-xl bg-(--tapiz-selected-soft) px-3 py-2.5 text-sm">
            <span className="font-medium text-txt-2">
              {labels.selectedCount(selectedQuestions.length)}
            </span>
            <span className="font-semibold text-txt-1">
              {labels.selectedPoints(selectedPoints)}
            </span>
          </div>
          {validationError ? <FormError message={validationError} /> : null}
          <Button
            variant="primary"
            fullWidth
            icon={<Plus size={14} />}
            loading={createPackage.isPending}
            onClick={handleCreate}
          >
            {labels.create}
          </Button>
        </Surface>
      </div>

      <Surface padding="md" className="space-y-4">
        <div className="flex items-start gap-3 border-b border-border/50 pb-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl tapiz-icon-tile">
            <Lock size={18} />
          </span>
          <div>
            <h3 className="text-base font-semibold text-txt-1">
              {labels.packagesTitle}
            </h3>
            <p className="mt-0.5 text-sm text-txt-3">
              {labels.packagesDescription}
            </p>
          </div>
        </div>
        {packagesLoading ? (
          <div className="h-28 animate-pulse rounded-xl bg-ink-300" />
        ) : packages.length === 0 ? (
          <EmptyState glyph="knowledge" message={labels.emptyPackages} />
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,0.7fr)_minmax(0,1.3fr)]">
            <div className="space-y-2">
              {packages.map((paper) => (
                <Button
                  key={paper.id}
                  type="button"
                  variant="ghost"
                  aria-pressed={activePackageId === paper.id}
                  onClick={() => setSelectedPackageId(paper.id)}
                  className={`flex h-auto w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left ${activePackageId === paper.id ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "border-border/55 hover:bg-ink-300"}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-txt-1">
                      {paper.title}
                    </span>
                    <span className="mt-1 block text-xs text-txt-3">
                      {labels.packageMeta(
                        paper.questionCount,
                        paper.variantCount,
                      )}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={
                        paper.status === "finalized" ? "success" : "muted"
                      }
                    >
                      {paper.status === "finalized"
                        ? labels.finalized
                        : labels.draft}
                    </Badge>
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </Button>
              ))}
            </div>
            {selectedPackage ? (
              <div className="space-y-4 rounded-xl border border-border/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-txt-1">
                      {selectedPackage.title}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-txt-3">
                      <Calendar size={13} />
                      {labels.packageMeta(
                        selectedPackage.questions.length,
                        selectedPackage.variantCount,
                      )}
                    </p>
                  </div>
                  {selectedPackage.status === "draft" ? (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Check size={13} />}
                      loading={finalizePackage.isPending}
                      onClick={handleFinalize}
                    >
                      {labels.finalize}
                    </Button>
                  ) : (
                    <Badge variant="success">{labels.finalized}</Badge>
                  )}
                </div>
                <AssessmentBlueprintSummary
                  blueprint={selectedPackage.blueprint}
                  title={labels.blueprint}
                  labels={labels.blueprintLabels}
                />
              </div>
            ) : (
              <EmptyState glyph="knowledge" message={labels.selectPackage} />
            )}
          </div>
        )}
      </Surface>

      <QuestionMetadataPanel
        key={editingQuestionId ?? "closed"}
        isOpen={editingQuestion !== null}
        questionText={editingQuestion?.text ?? ""}
        value={editingQuestion?.metadata ?? EMPTY_METADATA}
        labels={{
          title: labels.metadataTitle,
          subtitle: labels.metadataSubtitle,
          outcome: labels.blueprintLabels.outcome,
          outcomePlaceholder: labels.outcomePlaceholder,
          topic: labels.blueprintLabels.topic,
          topicPlaceholder: labels.topicPlaceholder,
          difficulty: labels.blueprintLabels.difficulty,
          save: labels.save,
          cancel: labels.cancel,
          difficulties: labels.blueprintLabels.difficulties,
        }}
        onClose={() => setEditingQuestionId(null)}
        onSave={(metadata) => {
          setSelectedQuestions((current) =>
            current.map((question) =>
              question.id === editingQuestionId
                ? { ...question, metadata }
                : question,
            ),
          );
          setEditingQuestionId(null);
        }}
      />
    </div>
  );
}
