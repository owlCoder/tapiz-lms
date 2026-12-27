export interface StudentRow {
  id: number; firstName: string; lastName: string; email: string;
  smer: string; indexNumber: number; enrollmentYear: number;
  isActive: boolean; universityId: number | null; facultyId: number | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
}
