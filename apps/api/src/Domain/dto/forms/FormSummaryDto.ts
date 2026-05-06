export interface FormSummaryDto {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  openAt: Date | null;
  closeAt: Date | null;
  createdAt: Date;
  responses: number;
}
