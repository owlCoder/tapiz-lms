import type { Team } from "@tapizlabs/sdk/teams";

/** "Tim 2" before "Tim 10". */
export const byTeamName = (a: Team, b: Team) => a.name.localeCompare(b.name, undefined, { numeric: true });

export type SplitMode = "size" | "count";

/** The sizes the server will make of `students`: they differ by at most one. */
export function splitPlan(students: number, mode: SplitMode, value: number): number[] {
  if (students < 1 || value < 1) return [];
  const teams = mode === "count" ? Math.min(value, students) : Math.ceil(students / value);
  return Array.from({ length: teams }, (_, index) => Math.floor(students / teams) + (index < students % teams ? 1 : 0));
}
