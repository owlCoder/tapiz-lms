export interface FormSummaryDto {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  createdAt: Date;
  responses: number;
}
