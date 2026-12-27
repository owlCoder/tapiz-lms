export interface AssistantRow {
  id: number; firstName: string; lastName: string; email: string;
  isActive: boolean; facultyId: number | null; universityId: number | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
  departmentName?: string | null; chairName?: string | null;
}
