// Study-programme colour map and style helper used in enrollment panels.
const SMER_COLORS: Record<string, { bg: string; text: string }> = {
  PR: { bg: "bg-primary-300/15", text: "text-primary-300" },
  SI: { bg: "bg-fuchsia-500/15", text: "text-fuchsia-500" },
  IE: { bg: "bg-good/15", text: "text-good" },
  RT: { bg: "bg-signal-400/15", text: "text-signal-400" },
  EE: { bg: "bg-yellow-500/15", text: "text-yellow-500" },
  RN: { bg: "bg-pink-500/15", text: "text-pink-500" },
};

export function smerStyle(smer: string): { bg: string; text: string } {
  return SMER_COLORS[smer] ?? { bg: "bg-ink-400", text: "text-txt-3" };
}
