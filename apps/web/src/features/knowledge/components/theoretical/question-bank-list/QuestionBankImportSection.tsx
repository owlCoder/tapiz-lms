import { useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../shared/queryKeys";
import { useToast } from "../../../../../shared/hooks/useToast";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { FileUpload, Plus, Trash, X } from "../../../../../shared/components/icons";
import { bankService } from "../../../services/knowledgeService";
import type { QuestionDetailDto } from "../../../models/QuestionBank";

type QuestionType = "single" | "multiple" | "truefalse";

interface ImportedTagDraft {
  name: string;
  color?: string;
}

interface ImportedOptionDraft {
  text: string;
  is_correct: boolean;
}

interface ImportedQuestionDraft {
  text: string;
  type: QuestionType;
  points: number;
  explanation: string;
  options: ImportedOptionDraft[];
  tags: ImportedTagDraft[];
}

interface Props {
  subjectId: number;
  onImported?: (bankId: number) => void;
}

interface ParsedImportPayload {
  bankName: string;
  questions: ImportedQuestionDraft[];
}

const FALLBACK_TRUE_FALSE_OPTIONS: ImportedOptionDraft[] = [
  { text: "Tačno", is_correct: true },
  { text: "Netačno", is_correct: false },
];

function createEmptyImportedQuestion(): ImportedQuestionDraft {
  return {
    text: "",
    type: "single",
    points: 1,
    explanation: "",
    options: [
      { text: "", is_correct: true },
      { text: "", is_correct: false },
    ],
    tags: [],
  };
}

function ensureValidOptions(type: QuestionType, options: ImportedOptionDraft[]): ImportedOptionDraft[] {
  if (type === "truefalse") {
    const firstCorrect = options.find((option) => option.is_correct);
    const isTrueCorrect = firstCorrect ? !firstCorrect.text.toLocaleLowerCase().includes("false") : true;
    return [
      { text: FALLBACK_TRUE_FALSE_OPTIONS[0].text, is_correct: isTrueCorrect },
      { text: FALLBACK_TRUE_FALSE_OPTIONS[1].text, is_correct: !isTrueCorrect },
    ];
  }

  const compact = options
    .map((option) => ({
      text: option.text.trim(),
      is_correct: Boolean(option.is_correct),
    }))
    .filter((option) => option.text.length > 0);

  const next = compact.length >= 2
    ? compact
    : [
        { text: "", is_correct: true },
        { text: "", is_correct: false },
      ];

  if (!next.some((option) => option.is_correct)) {
    next[0] = { ...next[0], is_correct: true };
  }

  if (type === "single") {
    let hasCorrect = false;
    for (let index = 0; index < next.length; index += 1) {
      if (!next[index].is_correct) continue;
      if (!hasCorrect) {
        hasCorrect = true;
      } else {
        next[index] = { ...next[index], is_correct: false };
      }
    }
  }

  return next;
}

function normalizeRawTag(raw: unknown, tagColorByName: Map<string, string>): ImportedTagDraft | null {
  if (typeof raw === "string") {
    const name = raw.trim();
    if (!name) return null;

    const color = tagColorByName.get(name.toLowerCase());
    return color ? { name, color } : { name };
  }

  if (!raw || typeof raw !== "object") return null;

  const name = String((raw as { name?: unknown }).name ?? "").trim();
  if (!name) return null;

  const colorValue = (raw as { color?: unknown }).color;
  const color =
    typeof colorValue === "string" && colorValue.trim()
      ? colorValue.trim()
      : tagColorByName.get(name.toLowerCase());

  return color ? { name, color } : { name };
}

function normalizeRawQuestion(
  raw: unknown,
  tagColorByName: Map<string, string> = new Map(),
): ImportedQuestionDraft | null {
  if (!raw || typeof raw !== "object") return null;

  const candidate = raw as {
    text?: unknown;
    type?: unknown;
    points?: unknown;
    explanation?: unknown;
    options?: unknown;
    tags?: unknown;
  };

  const text = typeof candidate.text === "string" ? candidate.text.trim() : "";
  if (!text) return null;

  const type: QuestionType =
    candidate.type === "multiple" || candidate.type === "truefalse" ? candidate.type : "single";

  const points =
    typeof candidate.points === "number" && Number.isFinite(candidate.points)
      ? candidate.points
      : 1;

  const explanation = typeof candidate.explanation === "string" ? candidate.explanation : "";

  const rawOptions = Array.isArray(candidate.options) ? candidate.options : [];
  const options = rawOptions
    .map((option) => {
      if (!option || typeof option !== "object") return null;

      const textValue = String((option as { text?: unknown }).text ?? "").trim();
      if (!textValue) return null;

      return {
        text: textValue,
        is_correct: Boolean((option as { is_correct?: unknown }).is_correct),
      } satisfies ImportedOptionDraft;
    })
    .filter((option): option is ImportedOptionDraft => option !== null);

  const rawTags = Array.isArray(candidate.tags) ? candidate.tags : [];
  const tags = rawTags
    .map((tag) => normalizeRawTag(tag, tagColorByName))
    .filter((tag): tag is ImportedTagDraft => tag !== null);

  const normalizedOptions = ensureValidOptions(type, options);
  if (type !== "truefalse" && normalizedOptions.length < 2) return null;

  return {
    text,
    type,
    points,
    explanation,
    options: normalizedOptions,
    tags,
  };
}

function parseImportPayload(rawText: string): ParsedImportPayload {
  const parsed = JSON.parse(rawText) as unknown;

  const payload = parsed as {
    bank?: { name?: unknown };
    questions?: unknown[];
    tags?: unknown[];
  };

  const tagColorByName = new Map<string, string>();

  if (!Array.isArray(parsed) && Array.isArray(payload.tags)) {
    payload.tags.forEach((tag) => {
      if (!tag || typeof tag !== "object") return;

      const name = String((tag as { name?: unknown }).name ?? "").trim();
      const color = String((tag as { color?: unknown }).color ?? "").trim();

      if (!name || !color) return;

      tagColorByName.set(name.toLowerCase(), color);
    });
  }

  const rawQuestions = Array.isArray(parsed)
    ? parsed
    : Array.isArray(payload.questions)
      ? payload.questions
      : [];

  const questions = rawQuestions
    .map((entry) => normalizeRawQuestion(entry, tagColorByName))
    .filter((entry): entry is ImportedQuestionDraft => entry !== null);

  const bankName = typeof payload.bank?.name === "string" ? payload.bank.name.trim() : "";

  return { bankName, questions };
}

function parseTagsCsv(value: string): ImportedTagDraft[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
    .map((name) => ({ name }));
}

function getTagsCsv(tags: ImportedTagDraft[]): string {
  return tags.map((tag) => tag.name).join(", ");
}

export function QuestionBankImportSection({ subjectId, onImported }: Props) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bankName, setBankName] = useState("");
  const [importedQuestions, setImportedQuestions] = useState<ImportedQuestionDraft[]>([]);

  const clearImportState = () => {
    setBankName("");
    setImportedQuestions([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const importMutation = useMutation({
    mutationFn: async () => {
      const sanitizedBankName = bankName.trim();
      if (!sanitizedBankName) throw new Error("missing-bank-name");

      const validQuestions = importedQuestions
        .map((question) => ({
          ...question,
          text: question.text.trim(),
          explanation: question.explanation.trim(),
          options: ensureValidOptions(question.type, question.options),
        }))
        .filter((question) => question.text.length > 0 && question.options.length >= 2);

      if (validQuestions.length === 0) throw new Error("missing-questions");

      const createdBank = await bankService.create(subjectId, sanitizedBankName);
      const newBankId = createdBank.data.id;

      const bulkPayload = validQuestions.map((question) => ({
        text: question.text,
        type: question.type,
        points: question.points,
        explanation: question.explanation,
        options: question.options,
      }));

      const createdQuestionsResponse = await bankService.addQuestionsBulk(newBankId, bulkPayload);
      const createdQuestions = createdQuestionsResponse.data;

      const uniqueTagByName = new Map<string, { name: string; color: string }>();
      validQuestions.forEach((question) => {
        question.tags.forEach((tag) => {
          const normalized = tag.name.trim().toLowerCase();
          if (!normalized) return;
          if (!uniqueTagByName.has(normalized)) {
            uniqueTagByName.set(normalized, {
              name: tag.name.trim(),
              color: tag.color?.trim() || "#6366f1",
            });
          }
        });
      });

      const tagIdByName = new Map<string, number>();
      for (const [normalizedName, tagData] of uniqueTagByName.entries()) {
        const createdTag = await bankService.createTag(newBankId, tagData.name, tagData.color);
        tagIdByName.set(normalizedName, createdTag.data.id);
      }

      const tagAssignments: Array<Promise<unknown>> = [];
      createdQuestions.forEach((createdQuestion: QuestionDetailDto, index: number) => {
        const questionTags = validQuestions[index].tags;
        const tagIds = questionTags
          .map((tag) => tagIdByName.get(tag.name.trim().toLowerCase()))
          .filter((tagId): tagId is number => typeof tagId === "number");
        if (tagIds.length === 0) return;
        tagAssignments.push(bankService.setQuestionTags(createdQuestion.id, tagIds));
      });
      await Promise.all(tagAssignments);

      await queryClient.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      await queryClient.invalidateQueries({ queryKey: qk.questionBank(newBankId) });
      await queryClient.invalidateQueries({ queryKey: qk.bankTags(newBankId) });

      return { count: createdQuestions.length, bankId: newBankId };
    },
    onSuccess: ({ count, bankId }) => {
      showToast(t("banks.importSuccess", { count }), true);
      clearImportState();
      onImported?.(bankId);
    },
    onError: (error) => {
      if (error instanceof Error && error.message === "missing-bank-name") {
        showToast(t("banks.nameRequired"), false);
        return;
      }
      if (error instanceof Error && error.message === "missing-questions") {
        showToast(t("banks.importInvalid"), false);
        return;
      }
      showToast(t("banks.importError"), false);
    },
  });

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseImportPayload(await file.text());
      if (parsed.questions.length === 0) {
        showToast(t("banks.importInvalid"), false);
        return;
      }
      setImportedQuestions(parsed.questions);
      if (!bankName.trim()) {
        setBankName(parsed.bankName || file.name.replace(/\.json$/i, ""));
      }
    } catch {
      showToast(t("banks.importInvalid"), false);
    }
  };

  const setQuestion = (index: number, nextQuestion: ImportedQuestionDraft) => {
    setImportedQuestions((current) => current.map((question, questionIndex) => (
      questionIndex === index ? nextQuestion : question
    )));
  };

  return (
    <div className="space-y-3 border border-border-hi bg-ink-300 p-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.importSectionTitle")}
        </p>
        <p className="text-xs text-txt-4">{t("banks.importSectionHint")}</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-12">
        <div className="space-y-1 lg:col-span-5">
          <label className="text-xs font-semibold uppercase tracking-wide text-txt-4">
            {t("banks.nameLabel")}
          </label>
          <input
            value={bankName}
            onChange={(event) => setBankName(event.target.value)}
            className="w-full border border-border-hi bg-ink-200 px-3 py-2 text-sm text-txt-1 outline-none"
            placeholder={t("banks.namePlaceholder")}
          />
        </div>

        <div className="flex flex-wrap items-end gap-2 lg:col-span-7 lg:justify-start">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void handleFileChange(event)}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<FileUpload size={13} />}
            className="w-full sm:w-1/2 lg:w-auto"
            onClick={() => fileInputRef.current?.click()}
          >
            {t("banks.import")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<X size={13} />}
            className="w-full sm:w-1/2 lg:w-auto"
            onClick={clearImportState}
            disabled={importedQuestions.length === 0 && !bankName}
          >
            {t("examDraw.resetInputs")}
          </Button>
        </div>
      </div>

      {importedQuestions.length > 0 && (
        <div className="space-y-3 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">
              {t("banks.previewTitle", { count: importedQuestions.length })}
            </p>
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus size={12} />}
              onClick={() => setImportedQuestions((current) => [...current, createEmptyImportedQuestion()])}
            >
              {t("banks.newQuestion")}
            </Button>
          </div>

          <div className="space-y-2">
            {importedQuestions.map((question, index) => (
              <div key={`${index}-${question.text.slice(0, 12)}`} className="space-y-2 border border-border-hi bg-ink-200 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-txt-4">
                    #{index + 1}
                  </p>
                  <Button
                    size="xs"
                    variant="secondary"
                    icon={<Trash size={11} />}
                    onClick={() =>
                      setImportedQuestions((current) => current.filter((_, currentIndex) => currentIndex !== index))
                    }
                  >
                    {t("banks.deleteQuestion")}
                  </Button>
                </div>

                <textarea
                  value={question.text}
                  rows={2}
                  onChange={(event) => setQuestion(index, { ...question, text: event.target.value })}
                  className="w-full resize-none border border-border-hi bg-ink-300 px-3 py-2 text-sm text-txt-1 outline-none"
                  placeholder={t("banks.questionPlaceholder")}
                />

                <div className="grid gap-2 md:grid-cols-3">
                  <select
                    value={question.type}
                    className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1"
                    onChange={(event) => {
                      const nextType = event.target.value as QuestionType;
                      setQuestion(index, {
                        ...question,
                        type: nextType,
                        options: ensureValidOptions(nextType, question.options),
                      });
                    }}
                  >
                    <option value="single">{t("banks.typeLabels.single")}</option>
                    <option value="multiple">{t("banks.typeLabels.multiple")}</option>
                    <option value="truefalse">{t("banks.typeLabels.truefalse")}</option>
                  </select>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={question.points}
                    onChange={(event) =>
                      setQuestion(index, {
                        ...question,
                        points: Math.max(0.5, Number(event.target.value) || 1),
                      })
                    }
                    className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1 outline-none"
                  />
                  <input
                    type="text"
                    value={getTagsCsv(question.tags)}
                    onChange={(event) => setQuestion(index, { ...question, tags: parseTagsCsv(event.target.value) })}
                    className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1 outline-none"
                    placeholder={t("banks.tags.panelTitle")}
                  />
                </div>

                <div className="space-y-1.5">
                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center gap-2">
                      <button
                        type="button"
                        className={`h-4 w-4 border ${option.is_correct ? "border-good bg-good" : "border-border-hi"}`}
                        onClick={() => {
                          const nextOptions = question.options.map((currentOption, currentIndex) => {
                            if (question.type === "single") {
                              return { ...currentOption, is_correct: currentIndex === optionIndex };
                            }
                            if (currentIndex === optionIndex) {
                              return { ...currentOption, is_correct: !currentOption.is_correct };
                            }
                            return currentOption;
                          });
                          setQuestion(index, { ...question, options: nextOptions });
                        }}
                      />
                      <input
                        value={option.text}
                        onChange={(event) => {
                          const nextOptions = question.options.map((currentOption, currentIndex) => (
                            currentIndex === optionIndex
                              ? { ...currentOption, text: event.target.value }
                              : currentOption
                          ));
                          setQuestion(index, { ...question, options: nextOptions });
                        }}
                        className="flex-1 border border-border-hi bg-ink-300 px-2 py-1.5 text-xs text-txt-1 outline-none"
                      />
                      {question.type !== "truefalse" && question.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextOptions = question.options.filter((_, currentIndex) => currentIndex !== optionIndex);
                            setQuestion(index, { ...question, options: ensureValidOptions(question.type, nextOptions) });
                          }}
                          className="text-warn"
                        >
                          <Trash size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                  {question.type !== "truefalse" && (
                    <Button
                      size="xs"
                      variant="secondary"
                      icon={<Plus size={11} />}
                      onClick={() =>
                        setQuestion(index, {
                          ...question,
                          options: [...question.options, { text: "", is_correct: false }],
                        })
                      }
                    >
                      {t("banks.addOption")}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button
              size="sm"
              loading={importMutation.isPending}
              onClick={() => importMutation.mutate()}
              className="w-full sm:w-1/2 lg:w-auto"
            >
              {t("banks.importCreate")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
