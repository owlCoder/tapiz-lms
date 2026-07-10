export interface AssistantProfileDto {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: Date | null;
  createdAt: Date;
  universityName: string | null;
  facultyName: string | null;
}
