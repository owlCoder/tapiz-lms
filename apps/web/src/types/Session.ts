import type { Subject } from "./Subject";

export interface Session {
  id: number;
  sessionNumber: number;
  qrToken: string;
  qrExpiresAt: string;
  isActive: boolean;
  createdAt: string;
  subject?: Subject;
}
