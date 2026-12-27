import type { QuestionDetailDto } from "../../../../models/QuestionBank";

export type QuestionType = QuestionDetailDto["type"];

export type ImportedTagDraft = {
  name: string;
  color?: string;
};

export type ImportedOptionDraft = {
  text: string;
  is_correct: boolean;
};

export type ImportedQuestionDraft = {
  text: string;
  type: QuestionType;
  points: number;
  explanation: string;
  options: ImportedOptionDraft[];
  tags: ImportedTagDraft[];
};

export type ParsedImportPayload = {
  bankName: string;
  questions: ImportedQuestionDraft[];
};

export type ImportBankDialogProps = {
  subjectId: number;
  onImported?: (bankId: number) => void;
  onClose: () => void;
};

export type QuestionImportPreviewProps = {
  questions: ImportedQuestionDraft[];
  onAddQuestion: () => void;
  onQuestionChange: (index: number, nextQuestion: ImportedQuestionDraft) => void;
  onQuestionDelete: (index: number) => void;
};

export type ImportedQuestionEditorProps = {
  question: ImportedQuestionDraft;
  index: number;
  onChange: (nextQuestion: ImportedQuestionDraft) => void;
  onDelete: () => void;
};

export type ImportedOptionRowProps = {
  option: ImportedOptionDraft;
  optionIndex: number;
  question: ImportedQuestionDraft;
  onQuestionChange: (nextQuestion: ImportedQuestionDraft) => void;
};
