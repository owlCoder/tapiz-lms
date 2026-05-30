export interface Department {
  id: number;
  facultyId: number;
  name: string;
  shortName: string | null;
  isActive: boolean | null;
  createdAt: Date | null;
}
