import type { FormQuestionStat } from "../../../models/FormResponseStats";

export interface FormResponseStatsViewProps {
  formId: number;
}

export interface BarOptionProps {
  text: string;
  count: number;
  percentage: number;
  color: string;
}

export interface TextAnswersProps {
  answers: string[];
}

export interface QuestionStatCardProps {
  stat: FormQuestionStat;
}
