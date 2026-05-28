import { Result } from "../../../shared/result";
import { FormQuestionDto } from "../../dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../dto/forms/FormResponseDto";

export interface FormQuestionStatOption { text: string; count: number; percentage: number; }
export interface FormQuestionStat {
  id: number;
  text: string;
  type: string;
  totalResponses: number;
  options?: FormQuestionStatOption[];
  answers?: string[];
}
export interface FormResponseStatsDto { questions: FormQuestionStat[]; }

export interface IFormResponseService {
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>>;
  getResponseStats(formId: number, assistantId: number): Promise<Result<FormResponseStatsDto | null>>;
  getResponseStatsByToken(token: string): Promise<Result<FormResponseStatsDto | null>>;
  getPublicResponsesData(token: string): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>>;
  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>>;
  deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>>;
  updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>>;
}