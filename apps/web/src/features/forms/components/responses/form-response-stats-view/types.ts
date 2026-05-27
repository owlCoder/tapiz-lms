import type { FormQuestionStat } from "../../../models/FormResponseStats";

import type { FormResponseStatsDto } from "../../../models/FormResponseStats";

export interface FormResponseStatsViewProps {
  formId?: number;
  stats?: FormResponseStatsDto;
  loading?: boolean;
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
