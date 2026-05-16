export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Labaratorijske vežbe"
  | "Konsultacije";

export const SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Labaratorijske vežbe",
  "Konsultacije",
];

export interface Session {
  id: number;
  sessionNumber: number;
  sessionType: SessionType;
  qrToken: string;
  qrExpiresAt: string;
  isActive: boolean;
  createdAt: string;
}
