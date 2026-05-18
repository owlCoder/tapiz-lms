import { Result } from "../../../shared/result";
import { FormQuestionDto } from "../../dto/forms/FormQuestionDto";
import { FormResponseDto } from "../../dto/forms/FormResponseDto";

export interface IFormResponseRepository {
  getResponses(formId: number): Promise<Result<{ questions: FormQuestionDto[]; responses: FormResponseDto[] } | null>>;
  submitResponse(token: string, answers: Record<string, string | string[]>, ip: string | null): Promise<Result<void>>;
  deleteResponse(responseId: number, assistantId: number): Promise<Result<boolean>>;
  updateResponse(responseId: number, assistantId: number, answers: Record<string, string | string[]>): Promise<Result<boolean>>;
}