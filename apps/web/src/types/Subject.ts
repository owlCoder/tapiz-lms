export interface Subject {
  id: number;
  name: string;
  code: string;
  isActive: boolean;
  createdAt: string;
  assistant?: { id: number; firstName: string; lastName: string };
}
