import { FALLBACK_TRUE_FALSE_OPTIONS } from "./constants";
import { importedOptionSchema, importedQuestionSchema, importedTagSchema, importPayloadSchema } from "./schema";
import type { ImportedOptionDraft, ImportedQuestionDraft, ImportedTagDraft, ParsedImportPayload, QuestionType } from "./types";

export function createEmptyImportedQuestion(): ImportedQuestionDraft {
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

export function ensureValidOptions(type: QuestionType, options: ImportedOptionDraft[]): ImportedOptionDraft[] {
  if (type === "truefalse") {
    const firstCorrect = options.find((option) => option.is_correct);
    const isTrueCorrect = firstCorrect ? !firstCorrect.text.toLocaleLowerCase().includes("false") : true;
    return [
      { text: FALLBACK_TRUE_FALSE_OPTIONS[0].text, is_correct: isTrueCorrect },
      { text: FALLBACK_TRUE_FALSE_OPTIONS[1].text, is_correct: !isTrueCorrect },
    ];
  }

  const compact = options
    .map((option) => ({ text: option.text.trim(), is_correct: Boolean(option.is_correct) }))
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
  const parsedTag = importedTagSchema.safeParse(raw);
  if (!parsedTag.success) return null;

  const name = parsedTag.data.name.trim();
  if (!name) return null;

  const color = parsedTag.data.color?.trim() || tagColorByName.get(name.toLowerCase());

  return color ? { name, color } : { name };
}

export function normalizeRawQuestion(
  raw: unknown,
  tagColorByName: Map<string, string> = new Map(),
): ImportedQuestionDraft | null {
  const parsedQuestion = importedQuestionSchema.safeParse(raw);
  if (!parsedQuestion.success) return null;

  const rawOptions = parsedQuestion.data.options;

  const options = rawOptions
    .map((option) => importedOptionSchema.safeParse(option))
    .filter((result): result is ReturnType<typeof importedOptionSchema.safeParse> & { success: true } => result.success)
    .map((result) => result.data);

  const tags = parsedQuestion.data.tags
    .map((tag) => normalizeRawTag(tag, tagColorByName))
    .filter((tag): tag is ImportedTagDraft => tag !== null);

  const normalizedOptions = ensureValidOptions(parsedQuestion.data.type, options);

  if (parsedQuestion.data.type !== "truefalse" && normalizedOptions.length < 2) return null;

  return {
    text: parsedQuestion.data.text,
    type: parsedQuestion.data.type,
    points: parsedQuestion.data.points,
    explanation: parsedQuestion.data.explanation,
    options: normalizedOptions,
    tags,
  };
}

export function parseImportPayload(rawText: string): ParsedImportPayload {
  const parsedJson = JSON.parse(rawText) as unknown;
  const payload = importPayloadSchema.parse(parsedJson);

  const tagColorByName = new Map<string, string>();

  if (!Array.isArray(payload) && Array.isArray(payload.tags)) {
    payload.tags.forEach((tag) => {
      const parsedTag = importedTagSchema.safeParse(tag);
      if (!parsedTag.success) return;

      const name = parsedTag.data.name.trim();
      const color = parsedTag.data.color?.trim();

      if (!name || !color) return;

      tagColorByName.set(name.toLowerCase(), color);
    });
  }

  const rawQuestions = Array.isArray(payload) ? payload : payload.questions;

  const questions = rawQuestions
    .map((entry) => normalizeRawQuestion(entry, tagColorByName))
    .filter((entry): entry is ImportedQuestionDraft => entry !== null);

  const bankName = Array.isArray(payload) ? "" : payload.bank?.name?.trim() ?? "";

  return { bankName, questions };
}

export function parseTagsCsv(value: string): ImportedTagDraft[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
    .map((name) => ({ name }));
}

export function getTagsCsv(tags: ImportedTagDraft[]): string {
  return tags.map((tag) => tag.name).join(", ");
}
