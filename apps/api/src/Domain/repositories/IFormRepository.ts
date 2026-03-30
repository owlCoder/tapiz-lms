import { Result } from "../../core/Result";

export interface FormSummaryDto {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  createdAt: Date;
  responses: number;
}

export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: any[];
  position: number;
}

export interface FormDetailDto {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  questions: FormQuestionDto[];
}

export interface FormResponseDto {
  id: number;
  answers: Record<string, any>;
  submittedAt: Date;
}

export interface CreateFormDto {
  title: string;
  description?: string;
  questions?: { label: string; type?: string; required?: boolean; options?: any[]; }[];
}

export interface UpdateFormDto {
  title?: string;
  description?: string;
  isActive?: boolean;
  questions?: { label: string; type?: string; required?: boolean; options?: any[]; }[];
}

export interface IFormRepository {
  listByAssistant(assistantId: number): Promise<Result<FormSummaryDto[]>>;
  create(assistantId: number, dto: CreateFormDto): Promise<Result<{ id: number; publicToken: string }>>;
  findById(formId: number, assistantId: number): Promise<Result<FormDetailDto | null>>;
  update(formId: number, assistantId: number, dto: UpdateFormDto): Promise<Result<void>>;
  delete(formId: number, assistantId: number): Promise<Result<boolean>>;
  getResponses(formId: number, assistantId: number): Promise<Result<{ questions: any[]; responses: FormResponseDto[] } | null>>;
  findPublicByToken(token: string): Promise<Result<FormDetailDto | null>>;
  submitResponse(token: string, answers: Record<string, any>, ip: string | null): Promise<Result<void>>;
}
