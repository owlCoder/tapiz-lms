import { evalFormula } from "./scoreSheetCalculations";

export function validateFormula(formula: string, colIds: number[]): string | null {
  if (!formula.trim()) return "Formula ne sme biti prazna.";
  const refs = [...formula.matchAll(/col(\d+)/gi)].map(m => Number(m[1]));
  const missing = refs.filter(id => !colIds.includes(id));
  if (missing.length > 0) return `Nepostojeće kolone: ${missing.map(id => `col${id}`).join(", ")}`;
  const dummy: Record<number, number> = {};
  colIds.forEach(id => { dummy[id] = 50; });
  try { evalFormula(formula, dummy); return null; }
  catch { return "Formula je nevažeća — proveriti sintaksu."; }
}
