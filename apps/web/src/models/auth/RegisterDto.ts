export interface RegisterDto {
  studyProgramId?: number;
  smer?: string;
  indexNumber: number;
  enrollmentYear: number;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
  grupa?: number | null;
  universityId?: number | null;
  facultyId?: number | null;
}
