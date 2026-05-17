export interface Chair {
  id: number;
  departmentId: number;
  name: string;
  shortName: string | null;
  isActive: boolean | null;
  createdAt: Date | null;
}
