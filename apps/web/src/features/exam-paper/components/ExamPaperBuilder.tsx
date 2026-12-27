import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { examService } from "@tapizlabs/sdk/exams";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { BookOpen, Button, CheckSquare, ChevronLeft, Edit, EmptyState, FieldLabel, FormError, Input, Pagination, Plus, Select, Trash } from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { CheckMark } from "../../../shared/components/ui/CheckMark";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../shared/hooks/useToast";
import { dateLocale } from "../../../utils/date";
import { useCreateExamPaperPackage } from "../hooks/useExamPaper";
import { blueprintLabels } from "../labels";
import { QuestionMetadataPanel, type QuestionMetadata } from "./QuestionMetadataPanel";

interface ExamPaperBuilderProps {
  subjectId: number;
  onClose: () => void;
  onCreated: (packageId: number) => void;
}

interface SelectedQuestion {
  id: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  metadata: QuestionMetadata;
}

const EMPTY_METADATA: QuestionMetadata = { outcome: "", topic: "", difficulty: "unspecified" };

const hasMetadata = ({ outcome, topic, difficulty }: QuestionMetadata) =>
  Boolean(outcome.trim() || topic.trim() || difficulty !== "unspecified");

const card = "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

/** Picking questions from a bank on the left, the exam they make on the right. */
export function ExamPaperBuilder({ subjectId, onClose, onCreated }: ExamPaperBuilderProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { data: banks = [] } = useQuery({
    queryKey: ["knowledge", "banks", subjectId, "exam-paper"],
    queryFn: () => bankService.list(subjectId, 1, 100).then((response) => response.data.data),
  });
  const { data: examTerms = [] } = useQuery({
    queryKey: ["exams", "terms", subjectId, "exam-paper"],
    queryFn: () => examService.listTerms(subjectId).then((response) => response.data),
  });
  const createPackage = useCreateExamPaperPackage(subjectId);

  const [bankId, setBankId] = useState<number | null>(null);
  const [examTermId, setExamTermId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [seed, setSeed] = useState("");
  const [variantCount, setVariantCount] = useState("2");
  const [selected, setSelected] = useState<SelectedQuestion[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeBankId = bankId ?? banks[0]?.id ?? null;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const { data: result, isLoading } = useQuery({
    queryKey: ["knowledge", "bank-questions", activeBankId, page, search, "exam-paper"],
    queryFn: () => bankService.getQuestions(activeBankId!, page, 20, search || undefined).then((response) => response.data),
    enabled: activeBankId !== null,
  });
  const questions = result?.data ?? [];
  const selectedIds = new Set(selected.map((question) => question.id));
  const points = selected.reduce((sum, question) => sum + question.points, 0);
  const editing = selected.find((question) => question.id === editingId) ?? null;
  const labels = blueprintLabels(t);

  const toggle = (question: Omit<SelectedQuestion, "metadata">) => {
    setError(null);
    setSelected((current) => current.some((item) => item.id === question.id)
      ? current.filter((item) => item.id !== question.id)
      : [...current, { ...question, metadata: { ...EMPTY_METADATA } }]);
  };

  const changeBank = (value: number) => {
    setBankId(value);
    setSelected([]);
    setSearchInput("");
    setSearch("");
    setPage(1);
    setError(null);
  };

  const create = () => {
    const missing = !title.trim() ? "requiredTitle" : !activeBankId ? "requiredBank" : selected.length === 0 ? "requiredQuestions" : null;
    if (missing || !activeBankId) {
      setError(t(`exams.paper.${missing}`));
      return;
    }
    setError(null);
    createPackage.mutate(
      {
        title: title.trim(),
        examTermId,
        bankId: activeBankId,
        variantCount: Number(variantCount),
        seed: seed.trim() || undefined,
        questions: selected.map((question) => ({
          questionId: question.id,
          outcome: question.metadata.outcome.trim() || null,
          topic: question.metadata.topic.trim() || null,
          difficulty: question.metadata.difficulty,
        })),
      },
      {
        onSuccess: (response) => {
          showToast(t("exams.paper.createSuccess"), true);
          onCreated(response.data.id);
        },
        onError: () => showToast(t("exams.paper.createError"), false),
      },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" icon={<ChevronLeft size={16} />} aria-label={t("exams.backToList")} title={t("exams.backToList")} onClick={onClose} />
        <Input
          className="min-w-0 flex-1 basis-64"
          value={title}
          autoFocus
          aria-label={t("exams.paper.packageTitle")}
          placeholder={t("exams.paper.titlePlaceholder")}
          onChange={(event) => { setTitle(event.target.value); setError(null); }}
        />
        <span className="text-sm text-txt-3">{t("exams.paper.selectedCount", { count: selected.length })} · {t("exams.paper.selectedPoints", { points })}</span>
        <Button icon={<Plus size={15} />} loading={createPackage.isPending} onClick={create}>{t("exams.paper.create")}</Button>
      </div>
      {error && <FormError message={error} />}

      <div className="grid gap-3 lg:h-[clamp(28rem,calc(100svh-15rem),90rem)] lg:grid-cols-[minmax(0,1fr)_26rem]">
        <section className={card} aria-label={t("exams.paper.catalogTitle")}>
          <div className="grid gap-2 border-b border-(--tapiz-card-border) p-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <Select aria-label={t("exams.paper.questionBank")} value={activeBankId ?? ""} onChange={(event) => changeBank(Number(event.target.value))}>
              {banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}
            </Select>
            <SearchInput value={searchInput} onChange={setSearchInput} placeholder={t("exams.paper.questionSearch")} aria-label={t("exams.paper.questionSearch")} clearable wrapperClassName="w-full" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading ? <PageLoadingState /> : questions.length === 0 ? (
              <EmptyState size="compact" surface={false} icon={<BookOpen />} title={search ? t("exams.paper.noSearchResults") : t("exams.paper.emptyQuestions")} />
            ) : (
              <ul>
                {questions.map((question) => {
                  const checked = selectedIds.has(question.id);
                  return (
                    <li key={question.id} className="border-b border-(--tapiz-card-border)">
                      <button type="button" role="checkbox" aria-checked={checked} onClick={() => toggle(question)} className={`flex w-full cursor-pointer items-start gap-3 px-3 py-2.5 text-left ${checked ? "bg-(--tapiz-selected-soft)" : "hover:bg-(--tapiz-hover)"}`}>
                        <span className="mt-0.5"><CheckMark checked={checked} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-txt-1">{question.text}</span>
                          <span className="block text-xs text-txt-3">{t(`exams.paper.questionType.${question.type}`)} · {t("exams.paper.selectedPoints", { points: question.points })}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {result && result.totalPages > 1 && (
            <div className="border-t border-(--tapiz-card-border) px-3 py-2">
              <Pagination page={result.page} totalPages={result.totalPages} totalItems={result.total} pageSize={result.limit} onChange={setPage} labels={{ prev: t("exams.paper.previous"), next: t("exams.paper.next") }} />
            </div>
          )}
        </section>

        <section className={card} aria-label={t("exams.paper.selectedTitle")}>
          <div className="grid gap-3 border-b border-(--tapiz-card-border) p-3 sm:grid-cols-[minmax(0,1fr)_6rem]">
            <div>
              <FieldLabel htmlFor="paper-term">{t("exams.paper.examTerm")}</FieldLabel>
              <Select id="paper-term" value={examTermId ?? ""} onChange={(event) => setExamTermId(Number(event.target.value) || null)}>
                <option value="">{t("exams.paper.noExamTerm")}</option>
                {examTerms.map((term) => <option key={term.id} value={term.id}>{term.name} ({new Date(term.examAt).toLocaleDateString(dateLocale())})</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="paper-variants">{t("exams.paper.variants")}</FieldLabel>
              <Select id="paper-variants" value={variantCount} onChange={(event) => setVariantCount(event.target.value)}>
                {[1, 2, 3, 4, 5].map((count) => <option key={count} value={count}>{count}</option>)}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="paper-seed">{t("exams.paper.seed")}</FieldLabel>
              <Input id="paper-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder={t("exams.paper.seedPlaceholder")} title={t("exams.paper.seedHint")} />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {selected.length === 0 ? (
              <EmptyState size="compact" surface={false} icon={<CheckSquare />} title={t("exams.paper.selectedEmpty")} />
            ) : (
              <ol>
                {selected.map((question, index) => (
                  <li key={question.id} className="flex items-start gap-2 border-b border-(--tapiz-card-border) py-2 pr-1.5 pl-3">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-txt-1">{index + 1}. {question.text}</p>
                      <p className="text-xs text-txt-3">{hasMetadata(question.metadata) ? t("exams.paper.metadataConfigured") : labels.unspecified} · {t("exams.paper.selectedPoints", { points: question.points })}</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={<Edit size={15} />} aria-label={t("exams.paper.editMetadata")} title={t("exams.paper.editMetadata")} onClick={() => setEditingId(question.id)} />
                    <Button variant="ghost" size="sm" icon={<Trash size={15} />} aria-label={t("exams.paper.removeQuestion")} title={t("exams.paper.removeQuestion")} onClick={() => toggle(question)} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>

      <QuestionMetadataPanel
        key={editingId ?? "closed"}
        isOpen={editing !== null}
        questionText={editing?.text ?? ""}
        value={editing?.metadata ?? EMPTY_METADATA}
        labels={{
          title: t("exams.paper.metadataTitle"),
          subtitle: t("exams.paper.metadataSubtitle"),
          outcome: labels.outcome,
          outcomePlaceholder: t("exams.paper.outcomePlaceholder"),
          topic: labels.topic,
          topicPlaceholder: t("exams.paper.topicPlaceholder"),
          difficulty: labels.difficulty,
          save: t("exams.paper.save"),
          cancel: t("exams.paper.cancel"),
          difficulties: labels.difficulties,
        }}
        onClose={() => setEditingId(null)}
        onSave={(metadata) => {
          setSelected((current) => current.map((question) => (question.id === editingId ? { ...question, metadata } : question)));
          setEditingId(null);
        }}
      />
    </div>
  );
}
