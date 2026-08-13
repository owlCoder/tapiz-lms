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

export type QuestionBankImportSectionProps = {
  subjectId: number;
  onImported?: (bankId: number) => void;
};

export type QuestionBankImportControlsProps = {
  bankName: string;
  importedQuestionsCount: number;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onBankNameChange: (value: string) => void;
  onClear: () => void;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export type QuestionImportPreviewProps = {
  questions: ImportedQuestionDraft[];
  isImporting: boolean;
  onAddQuestion: () => void;
  onImport: () => void;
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
