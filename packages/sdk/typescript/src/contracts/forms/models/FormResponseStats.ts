export interface FormQuestionStatOption {
  text: string;
  count: number;
  percentage: number;
}

export interface FormQuestionStat {
  id: number;
  text: string;
  type: string;
  totalResponses: number;
  options?: FormQuestionStatOption[];
  answers?: string[];
}

export interface FormResponseStatsDto {
  questions: FormQuestionStat[];
}
