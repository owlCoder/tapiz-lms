export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Labaratorijske vežbe"
  | "Konsultacije";

export const ALL_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Labaratorijske vežbe",
  "Konsultacije",
];

export const TYPE_COLORS: Record<SessionType, string> = {
  "Predavanja": "bg-emerald-100 text-emerald-600",
  "Računarske vežbe": "bg-primary-100 text-primary-800",
  "Auditorne vežbe": "bg-violet-100 text-violet-800",
  "Labaratorijske vežbe": "bg-yellow-100 text-yellow-800",
  "Konsultacije": "bg-orange-100 text-orange-700",
};

export const TYPE_ACTIVE_COLORS: Record<SessionType, string> = {
  "Predavanja": "bg-emerald-200 text-emerald-800 ring-1 ring-emerald-600",
  "Računarske vežbe": "bg-primary-200 text-primary-900 ring-1 ring-primary-500",
  "Auditorne vežbe": "bg-violet-200 text-violet-900 ring-1 ring-violet-500",
  "Labaratorijske vežbe": "bg-yellow-200 text-yellow-800 ring-1 ring-yellow-600",
  "Konsultacije": "bg-orange-200 text-orange-900 ring-1 ring-orange-500",
};

export const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  Predavanja: "bg-emerald-500",
  "Računarske vežbe": "bg-primary-500",
  "Auditorne vežbe": "bg-violet-500",
  "Labaratorijske vežbe": "bg-amber-500",
  "Konsultacije": "bg-orange-100",
};