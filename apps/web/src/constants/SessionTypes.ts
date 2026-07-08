export type SessionType =
  | "Predavanja"
  | "Računarske vežbe"
  | "Auditorne vežbe"
  | "Laboratorijske vežbe"
  | "Konsultacije";

export const ALL_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
];

export const TYPE_COLORS: Record<SessionType, string> = {
  "Predavanja":            "border border-txt-3 text-txt-2 bg-[rgba(255,255,255,0.04)]",
  "Računarske vežbe":      "border border-primary-300 text-primary-300 bg-[rgba(94,231,255,0.08)]",
  "Auditorne vežbe":       "border border-signal-400 text-signal-400 bg-[rgba(212,255,58,0.06)]",
  "Laboratorijske vežbe":  "border border-warn text-warn bg-[rgba(255,122,77,0.08)]",
  "Konsultacije":          "border border-good text-good bg-[rgba(77,214,163,0.08)]",
};

export const TYPE_ACTIVE_COLORS: Record<SessionType, string> = {
  "Predavanja":            "border-2 border-txt-2 text-txt-1 bg-[rgba(255,255,255,0.08)]",
  "Računarske vežbe":      "border-2 border-primary-300 text-primary-300 bg-[rgba(94,231,255,0.15)]",
  "Auditorne vežbe":       "border-2 border-signal-400 text-signal-400 bg-[rgba(212,255,58,0.12)]",
  "Laboratorijske vežbe":  "border-2 border-warn text-warn bg-[rgba(255,122,77,0.15)]",
  "Konsultacije":          "border-2 border-good text-good bg-[rgba(77,214,163,0.15)]",
};

export const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  "Predavanja":            "bg-txt-3",
  "Računarske vežbe":      "bg-primary-300",
  "Auditorne vežbe":       "bg-signal-400",
  "Laboratorijske vežbe":  "bg-warn",
  "Konsultacije":          "bg-good",
};
