import type { FormResponse } from "../../../models/FormResponse";

export interface Question {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
  position: number;
}

export interface DetailModalProps {
  response: FormResponse;
  questions: Question[];
  index: number;
  isOwner?: boolean;
  defaultEditing?: boolean;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onSave?: (responseId: number, answers: Record<string, string | string[]>) => Promise<void>;
}
