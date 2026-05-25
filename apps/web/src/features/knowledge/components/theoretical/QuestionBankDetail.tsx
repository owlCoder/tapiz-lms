import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { bankService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { BankTagsPanel } from "./BankTagsPanel";
import { QuestionTagSelector } from "./QuestionTagSelector";
import * as Icon from "../../../../shared/components/icons";
import type { QuestionDetailDto, QuestionTagDto } from "../../models/QuestionBank";

interface Props {
  bankId: number;
  bankName: string;
  subjectId: number;
  autoOpenForm?: boolean;
}

type QuestionType = "single" | "multiple" | "truefalse";
type QuestionWithTags = QuestionDetailDto & { tags?: QuestionTagDto[] };

function emptyForm() {
  return {
    text: "",
    type: "single" as QuestionType,
    points: 1,
    explanation: "",
    options: [
      { text: "", is_correct: false },
      { text: "", is_correct: false },
    ],
    trueFalseCorrect: "true" as "true" | "false",
  };
}

export function QuestionBankDetail({ bankId, bankName, subjectId, autoOpenForm = false }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(autoOpenForm);
  const [editingQuestion, setEditingQuestion] = useState<QuestionWithTags | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [confirmDeleteQ, setConfirmDeleteQ] = useState<QuestionDetailDto | null>(null);

  const { data: bank, isLoading } = useQuery({
    queryKey: qk.questionBank(bankId),
    queryFn: () => bankService.get(bankId).then(r => r.data),
  });

  const { data: bankTags = [] } = useQuery({
    queryKey: qk.bankTags(bankId),
    queryFn: () => bankService.listTags(bankId).then(r => r.data),
  });

  const addMutation = useMutation({
    mutationFn: () => bankService.addQuestion(bankId, {
      ...form,
      options: form.type === "truefalse"
        ? [{ text: "Ta\u010dno", is_correct: form.trueFalseCorrect === "true" }, { text: "Neta\u010dno", is_correct: form.trueFalseCorrect === "false" }]
        : form.options,
    }),
    onSuccess: async (res) => {
      if (selectedTagIds.length > 0) {
        await bankService.setQuestionTags(res.data.id, selectedTagIds);
      }
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setShowForm(false);
      setForm(emptyForm());
      setSelectedTagIds([]);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => bankService.updateQuestion(bankId, editingQuestion!.id, {
      ...form,
      options: form.type === "truefalse"
        ? [{ text: "Ta\u010dno", is_correct: form.trueFalseCorrect === "true" }, { text: "Neta\u010dno", is_correct: form.trueFalseCorrect === "false" }]
        : form.options,
    }),
    onSuccess: async () => {
      if (editingQuestion) {
        await bankService.setQuestionTags(editingQuestion.id, selectedTagIds);
      }
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      setEditingQuestion(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (questionId: number) => bankService.deleteQuestion(bankId, questionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setConfirmDeleteQ(null);
    },
  });

  const openEdit = (q: QuestionWithTags) => {
    setEditingQuestion(q);
    setShowForm(false);
    const tfCorrect = q.type === "truefalse"
      ? (q.options.find(o => o.is_correct)?.text === "Ta\u010dno" ? "true" : "false")
      : "true";
    setForm({
      text: q.text,
      type: q.type,
      points: q.points,
      explanation: q.explanation ?? "",
      options: q.options.map(o => ({ text: o.text, is_correct: o.is_correct })),
      trueFalseCorrect: tfCorrect as "true" | "false",
    });
    setSelectedTagIds((q.tags ?? []).map((tag) => tag.id));
  };

  const openNew = () => {
    setForm(emptyForm());
    setEditingQuestion(null);
    setShowForm(true);
    setSelectedTagIds([]);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingQuestion(null);
  };

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-20" /></div>
        <Skeleton className="h-9 w-32" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3 space-y-2 bg-ink-300 border border-border-hi">
          <div className="flex justify-between gap-3">
            <div className="flex-1 space-y-2"><Skeleton className="h-3 w-32" /><Skeleton className="h-4 w-full" /></div>
            <div className="flex gap-1.5 shrink-0"><Skeleton className="h-6 w-6" /><Skeleton className="h-6 w-6" /></div>
          </div>
          <div className="space-y-1 pl-2">{[0, 1, 2].map(j => <div key={j} className="flex items-center gap-2"><Skeleton className="w-3 h-3 rounded-full" /><Skeleton className="h-3 w-36" /></div>)}</div>
        </div>
      ))}
    </div>
  );
  if (!bank) return null;

  const questions = (bank.questions ?? []) as QuestionWithTags[];
  const isFormOpen = showForm || editingQuestion !== null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-txt-1">{bankName}</h3>
          <p className="text-xs mt-0.5 text-txt-4">
            {t("banks.questions_other", { count: questions.length })}
          </p>
        </div>
        {!isFormOpen && (
          <Button icon={<Icon.Plus size={15} />} onClick={openNew}>
            {t("banks.addQuestion")}
          </Button>
        )}
      </div>

      <BankTagsPanel bankId={bankId} />

      {isFormOpen && (
        <QuestionInlineForm
          title={editingQuestion ? t("banks.editQuestionTitle") : t("banks.newQuestion")}
          form={form}
          setForm={setForm}
          onSubmit={() => editingQuestion ? updateMutation.mutate() : addMutation.mutate()}
          onCancel={cancelForm}
          isPending={addMutation.isPending || updateMutation.isPending}
          bankTags={bankTags}
          selectedTagIds={selectedTagIds}
          onToggleTag={(tagId) =>
            setSelectedTagIds((ids) => ids.includes(tagId) ? ids.filter((id) => id !== tagId) : [...ids, tagId])
          }
        />
      )}

      {questions.length === 0 && !isFormOpen ? (
        <div className="py-10 text-center border border-dashed border-border-hi">
          <p className="text-sm text-txt-3">{t("banks.noQuestionsEmpty")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div
              key={q.id}
              className="px-4 py-3 space-y-2 bg-ink-300 border border-border-hi"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono mb-1 text-txt-4">
                    #{i + 1} {"\u00b7"} {t(`banks.typeLabels.${q.type}`)} {"\u00b7"} {q.points} {q.points === 1 ? t("banks.pointSingular") : t("banks.pointPlural")}
                  </p>
                  <p className="text-sm text-txt-1">{q.text}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button size="xs" variant="ghost" icon={<Icon.Edit size={12} />} onClick={() => openEdit(q)} title={t("banks.editQuestion")} />
                  <Button
                    size="xs"
                    variant="outline-danger"
                    icon={<Icon.Trash size={12} />}
                    onClick={() => setConfirmDeleteQ(q)}
                    title={t("banks.deleteQuestion")}
                  />
                </div>
              </div>
              <div className="space-y-1 pl-2">
                {q.options.map(o => (
                  <div key={o.id} className="flex items-center gap-2">
                    <span
                      className={`w-3 h-3 shrink-0 border ${o.is_correct ? "bg-good border-good" : "border-border-hi"} ${q.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
                    />
                    <span className={`text-xs ${o.is_correct ? "text-good" : "text-txt-3"}`}>
                      {o.text}
                    </span>
                  </div>
                ))}
              </div>
              {q.explanation && (
                <p className="text-xs italic pl-2 text-txt-4">
                  {t("banks.explanationPrefix")}{q.explanation}
                </p>
              )}
              <QuestionTagSelector
                questionId={q.id}
                bankId={bankId}
                bankTags={bankTags}
                questionTags={q.tags ?? []}
              />
            </div>
          ))}
        </div>
      )}

      {confirmDeleteQ && (
        <ConfirmDialog
          title={t("banks.deleteQuestionTitle")}
          description={`Pitanje "${confirmDeleteQ.text.slice(0, 60)}${confirmDeleteQ.text.length > 60 ? "â€¦" : ""}" Ä‡e biti trajno obrisano.`}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteQ.id)}
          onCancel={() => setConfirmDeleteQ(null)}
        />
      )}
    </div>
  );
}

interface FormState {
  text: string;
  type: QuestionType;
  points: number;
  explanation: string;
  options: { text: string; is_correct: boolean }[];
  trueFalseCorrect: "true" | "false";
}

function QuestionInlineForm({
  title, form, setForm, onSubmit, onCancel, isPending, bankTags, selectedTagIds, onToggleTag,
}: {
  title: string;
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  onSubmit: () => void;
  onCancel: () => void;
  isPending: boolean;
  bankTags: import("../../models/QuestionBank").QuestionTagDto[];
  selectedTagIds: number[];
  onToggleTag: (tagId: number) => void;
}) {
  const { t } = useTranslation("knowledge");
  const canSubmit =
    form.text.trim() &&
    (form.type === "truefalse" || (form.options.length >= 2 && form.options.some(o => o.is_correct)));

  const setOption = (i: number, field: "text" | "is_correct", val: string | boolean) => {
    setForm(f => {
      const opts = [...f.options];
      opts[i] = { ...opts[i], [field]: val };
      if (field === "is_correct" && val === true && f.type === "single") {
        return { ...f, options: opts.map((o, j) => ({ ...o, is_correct: j === i })) };
      }
      return { ...f, options: opts };
    });
  };

  return (
    <div className="p-4 space-y-4 animate-fade-in-up bg-ink-200 border border-border-hi border-t-2 border-t-primary-300">
      <div className="flex items-center gap-3">
        <div
          className="flex items-center justify-center w-8 h-8 shrink-0 bg-primary-300/10 border border-primary-300/20"
        >
          <Icon.CheckSquare size={14} className="text-primary-300" />
        </div>
        <p className="text-sm font-semibold text-txt-1">{title}</p>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5 text-txt-3">{t("banks.formTypePitanja")}</label>
        <div className="flex gap-2 flex-wrap">
          {(["single", "multiple", "truefalse"] as QuestionType[]).map(qtype => (
            <button
              key={qtype}
              type="button"
              onClick={() => setForm(f => ({ ...f, type: qtype }))}
              className={`px-3 py-1.5 text-xs border ${form.type === qtype ? "bg-primary-300/10 border-primary-300 text-primary-300" : "bg-ink-400 border-border-hi text-txt-3"}`}
            >
              {t(`banks.typeLabels.${qtype}`)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5 text-txt-3">{t("banks.formTextPitanja")}</label>
        <textarea
          rows={3}
          value={form.text}
          onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
          className="w-full px-3 py-2 text-sm outline-none resize-none bg-ink-400 border border-border-hi text-txt-1"
          placeholder={t("banks.questionPlaceholder")}
        />
      </div>

      <div className="flex gap-4 items-center">
        <div className="w-32">
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5 text-txt-3">{t("banks.formBodovi")}</label>
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={form.points}
            onChange={e => setForm(f => ({ ...f, points: parseFloat(e.target.value) || 1 }))}
            className="w-full px-3 py-2 text-sm outline-none bg-ink-400 border border-border-hi text-txt-1"
          />
        </div>
      </div>

      {form.type === "truefalse" && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-2 text-txt-3">{t("banks.formTacanOdgovor")}</label>
          <div className="flex gap-2">
            {(["true", "false"] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setForm(f => ({ ...f, trueFalseCorrect: v }))}
                className={`px-4 py-1.5 text-sm transition-all duration-150 border ${form.trueFalseCorrect === v ? "bg-good/10 border-good text-good" : "bg-ink-400 border-border-hi text-txt-3"}`}
              >
                {v === "true" ? t("banks.tfTrue") : t("banks.tfFalse")}
              </button>
            ))}
          </div>
        </div>
      )}

      {form.type !== "truefalse" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-txt-3">{t("banks.formOpcijeOdgovora")}</label>
            <Button
              size="xs"
              variant="ghost"
              icon={<Icon.Plus size={11} />}
              onClick={() => setForm(f => ({ ...f, options: [...f.options, { text: "", is_correct: false }] }))}
            >
              {t("banks.addOption")}
            </Button>
          </div>
          {form.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOption(i, "is_correct", !opt.is_correct)}
                className={`w-4 h-4 shrink-0 flex items-center justify-center border ${opt.is_correct ? "bg-good border-good" : "border-border-hi"} ${form.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
              >
                {opt.is_correct && <Icon.Check size={10} className="text-black" />}
              </button>
              <input
                value={opt.text}
                onChange={e => setOption(i, "text", e.target.value)}
                className="flex-1 px-2 py-1.5 text-sm outline-none bg-ink-400 border border-border-hi text-txt-1"
                placeholder={`Opcija ${i + 1}`}
              />
              {form.options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, options: f.options.filter((_, j) => j !== i) }))}
                  className="text-warn"
                >
                  <Icon.X size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5 text-txt-3">
          {t("banks.formObjasnjenje")}
        </label>
        <textarea
          rows={2}
          value={form.explanation}
          onChange={e => setForm(f => ({ ...f, explanation: e.target.value }))}
          className="w-full px-3 py-2 text-sm outline-none resize-none bg-ink-400 border border-border-hi text-txt-1"
          placeholder={t("banks.explanationPlaceholder")}
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-txt-3">{t("banks.tags.panelTitle")}</label>
        <div className="flex flex-wrap gap-2">
          {bankTags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => onToggleTag(tag.id)}
                className={`px-2 py-1 text-xs border transition-colors ${active ? "border-primary-300 text-primary-300 bg-primary-300/10" : "border-border-hi text-txt-3 bg-ink-400"}`}
              >
                {tag.name}
              </button>
            );
          })}
          {bankTags.length === 0 && (
            <span className="text-xs text-txt-4">{t("banks.tags.empty")}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-border">
        <Button
          size="sm"
          icon={<Icon.Check size={13} />}
          disabled={!canSubmit}
          loading={isPending}
          onClick={onSubmit}
        >
          {t("banks.saveQuestion")}
        </Button>
        <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onCancel} disabled={isPending}>
          {t("banks.cancel")}
        </Button>
      </div>
    </div>
  );
}

