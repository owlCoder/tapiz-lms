export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Laboratorijske vežbe"
  | "Konsultacije";

export const SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
];

export interface SessionAssistant {
  id: number;
  firstName: string;
  lastName: string;
}

export interface Session {
  id: number;
  sessionNumber: number;
  sessionType: SessionType;
  qrToken: string;
  qrExpiresAt: string;
  isActive: boolean;
  createdAt: string;
  assistant: SessionAssistant;
}
