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
  "Predavanja":            "border border-[var(--color-txt-3)] text-[var(--color-txt-2)] bg-[rgba(255,255,255,0.04)]",
  "Računarske vežbe":      "border border-[var(--color-primary-300)] text-[var(--color-primary-300)] bg-[rgba(94,231,255,0.08)]",
  "Auditorne vežbe":       "border border-[var(--color-signal-400)] text-[var(--color-signal-400)] bg-[rgba(212,255,58,0.06)]",
  "Labaratorijske vežbe":  "border border-[var(--color-warn)] text-[var(--color-warn)] bg-[rgba(255,122,77,0.08)]",
  "Konsultacije":          "border border-[var(--color-good)] text-[var(--color-good)] bg-[rgba(77,214,163,0.08)]",
};

export const TYPE_ACTIVE_COLORS: Record<SessionType, string> = {
  "Predavanja":            "border-2 border-[var(--color-txt-2)] text-[var(--color-txt-1)] bg-[rgba(255,255,255,0.08)]",
  "Računarske vežbe":      "border-2 border-[var(--color-primary-300)] text-[var(--color-primary-300)] bg-[rgba(94,231,255,0.15)]",
  "Auditorne vežbe":       "border-2 border-[var(--color-signal-400)] text-[var(--color-signal-400)] bg-[rgba(212,255,58,0.12)]",
  "Labaratorijske vežbe":  "border-2 border-[var(--color-warn)] text-[var(--color-warn)] bg-[rgba(255,122,77,0.15)]",
  "Konsultacije":          "border-2 border-[var(--color-good)] text-[var(--color-good)] bg-[rgba(77,214,163,0.15)]",
};

export const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  "Predavanja":            "bg-[var(--color-txt-3)]",
  "Računarske vežbe":      "bg-[var(--color-primary-300)]",
  "Auditorne vežbe":       "bg-[var(--color-signal-400)]",
  "Labaratorijske vežbe":  "bg-[var(--color-warn)]",
  "Konsultacije":          "bg-[var(--color-good)]",
};
