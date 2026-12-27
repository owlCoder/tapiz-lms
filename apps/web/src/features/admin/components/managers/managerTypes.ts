export interface FacultyManager {
  id: number; facultyId: number; email: string;
  firstName: string; lastName: string; isActive: boolean | null; createdAt: string | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
}
