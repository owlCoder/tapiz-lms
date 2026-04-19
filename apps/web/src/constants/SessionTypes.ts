export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Labaratorijske vežbe";

export const ALL_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Labaratorijske vežbe",
];

export const TYPE_COLORS: Record<SessionType, string> = {
  Predavanja: "bg-blue-50 text-blue-700",
  "Računarske vežbe": "bg-primary-50 text-primary-700",
  "Auditorne vežbe": "bg-violet-50 text-violet-700",
  "Labaratorijske vežbe": "bg-amber-50 text-amber-700",
};

export const TYPE_ACTIVE_COLORS: Record<SessionType, string> = {
  Predavanja: "bg-blue-100 text-blue-600 ring-1 ring-blue-400",
  "Računarske vežbe": "bg-primary-100 text-primary-600 ring-1 ring-primary-400",
  "Auditorne vežbe": "bg-violet-100 text-violet-600 ring-1 ring-violet-400",
  "Labaratorijske vežbe": "bg-amber-100 text-amber-600 ring-1 ring-amber-400",
};