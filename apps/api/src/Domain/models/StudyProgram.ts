export interface StudyProgram {
  id: number;
  facultyId: number;
  name: string;
  shortName: string;
  fullName: string | null;
  englishName: string | null;
  isActive: boolean | null;
  createdAt: Date | null;
}
