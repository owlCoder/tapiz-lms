import { FormPermission } from "./FormPermission";

export interface FormSummaryDto {
  id: number;
  assistantId: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  isResultsPublic: boolean;
  openAt: Date | null;
  closeAt: Date | null;
  createdAt: Date;
  responses: number;
  subjectId: number | null;
  permission: FormPermission;
}
