/**
 * Rewrites `colN` tokens in a formula string using `idMap` (old column id -> new column id).
 * Mirrors evalFormula.ts's own token regex exactly (`/col(\d+)/gi`) so remapped formulas stay
 * evaluable by the existing engine without any evaluator changes.
 *
 * A reference with no entry in `idMap` (e.g. the source column wasn't part of the clone) falls
 * back to the literal "0" — the same "missing value" behavior evalFormula.ts/formulaHelper.ts
 * already apply elsewhere, so no new error path is needed.
 */
export function remapFormula(formula: string, idMap: Map<number, number>): string {
  return formula.replace(/col(\d+)/gi, (_match, oldId: string) => {
    const newId = idMap.get(Number(oldId));
    return newId !== undefined ? `col${newId}` : "0";
  });
}
