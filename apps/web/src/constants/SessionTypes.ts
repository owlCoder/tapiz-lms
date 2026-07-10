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
  "Predavanja":            "rounded-full border border-txt-3 text-txt-2 bg-txt-3/5",
  "Računarske vežbe":      "rounded-full border border-primary-300 text-primary-300 bg-primary-300/8",
  "Auditorne vežbe":       "rounded-full border border-signal-400 text-signal-400 bg-signal-400/6",
  "Laboratorijske vežbe":  "rounded-full border border-warn text-warn bg-warn/8",
  "Konsultacije":          "rounded-full border border-good text-good bg-good/8",
};

export const TYPE_ACTIVE_COLORS: Record<SessionType, string> = {
  "Predavanja":            "rounded-full border-2 border-txt-2 text-txt-1 bg-txt-2/8",
  "Računarske vežbe":      "rounded-full border-2 border-primary-300 text-primary-300 bg-primary-300/15",
  "Auditorne vežbe":       "rounded-full border-2 border-signal-400 text-signal-400 bg-signal-400/12",
  "Laboratorijske vežbe":  "rounded-full border-2 border-warn text-warn bg-warn/15",
  "Konsultacije":          "rounded-full border-2 border-good text-good bg-good/15",
};

export const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  "Predavanja":            "bg-txt-3",
  "Računarske vežbe":      "bg-primary-300",
  "Auditorne vežbe":       "bg-signal-400",
  "Laboratorijske vežbe":  "bg-warn",
  "Konsultacije":          "bg-good",
};
