import { Column } from "../../shared/models/Column";
import { SheetFull } from "../../shared/models/SheetFull";

export type SortConfig = {
  colId: number | "studentName" | "indexNumber";
  dir: "asc" | "desc";
};

export function sortRows(
  rows: SheetFull["rows"],
  visibleCols: Column[],
  sortConfig: SortConfig,
  searchQuery: string
): SheetFull["rows"] {
  let filtered = rows;
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = rows.filter((r) =>
      r.studentName?.toLowerCase().includes(q) ||
      r.indexNumber?.toLowerCase().includes(q) ||
      visibleCols.some((c) => (r.computedCells[c.id] ?? "").toString().toLowerCase().includes(q))
    );
  }
  return filtered.sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";
    if (sortConfig.colId === "studentName") {
      aVal = a.studentName ?? "";
      bVal = b.studentName ?? "";
    } else if (sortConfig.colId === "indexNumber") {
      const parse = (idx: string | null | undefined) => {
        const m = (idx ?? "").match(/(\d+)\/(\d+)/);
        return m ? { num: parseInt(m[1]), year: parseInt(m[2]) } : { num: 0, year: 0 };
      };
      const ap = parse(a.indexNumber);
      const bp = parse(b.indexNumber);
      const yc = ap.year - bp.year;
      if (yc !== 0) return sortConfig.dir === "asc" ? yc : -yc;
      const nc = ap.num - bp.num;
      return sortConfig.dir === "asc" ? nc : -nc;
    } else {

      aVal = a.computedCells[sortConfig.colId] ?? "";
      bVal = b.computedCells[sortConfig.colId] ?? "";
    }
    const an = parseFloat(String(aVal));
    const bn = parseFloat(String(bVal));
    const cmp = !isNaN(an) && !isNaN(bn) ? an - bn : String(aVal).localeCompare(String(bVal), "sr");
    return sortConfig.dir === "asc" ? cmp : -cmp;
  });
}

/** Fraction of maxPoints used as the implicit pass threshold when none is set explicitly. */
export const DEFAULT_PASS_RATIO = 0.51;

type ThresholdCol = { maxPoints: number | null; passThreshold?: number | null };

/**
 * Absolute points required to pass a column. Returns the explicit passThreshold when set,
 * otherwise 51% of maxPoints when maxPoints is defined, or null when neither is known.
 */
export function effectivePassThreshold(col: ThresholdCol): number | null {
  if (col.passThreshold != null) return col.passThreshold;
  if (col.maxPoints != null) return Math.round(col.maxPoints * DEFAULT_PASS_RATIO * 100) / 100;
  return null;
}

/** Whether a numeric value passes the column's threshold. null when no threshold can be derived. */
export function isPassing(value: number, col: ThresholdCol): boolean | null {
  const threshold = effectivePassThreshold(col);
  if (threshold == null || isNaN(value)) return null;
  return value >= threshold;
}

export function numVal(v: string | undefined): number {
  if (v === undefined || v === null || v === "") return NaN;
  const n = parseFloat(v);
  return isNaN(n) ? NaN : n;
}

function evalFormula(formula: string, colValues: Record<number, number>): number | null {

  function getArgs(src: string): string[] {
    const args: string[] = [];
    let depth = 0, cur = "";
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === "(") { depth++; cur += ch; }
      else if (ch === ")") {
        if (depth === 0) { if (cur.trim()) args.push(cur.trim()); return args; }
        depth--; cur += ch;
      } else if (ch === "," && depth === 0) {
        args.push(cur.trim()); cur = "";
      } else { cur += ch; }
    }
    if (cur.trim()) args.push(cur.trim());
    return args;
  }

  function evalCondition(cond: string): boolean {
    let c = cond.trim();

    c = c.replace(/col(\d+)\s*<>\s*["']{2}/gi, (_, id) => {
      const val = colValues[Number(id)];
      return isNaN(val) ? "false" : "true";
    });

    c = c.replace(/col(\d+)/gi, (_, id) => {
      const val = colValues[Number(id)];
      return isNaN(val) ? "NaN" : String(val);
    });

    c = c.replace(/<>/g, "!==");
    c = c.replace(/([^!<>=])=(?!=)/g, "$1===");

    try {
      return !!new Function(`return (${c})`)();
    } catch {
      return false;
    }
  }

  function evalExpr(expr: string): number {
    expr = expr.trim();
    if (/^SUM\s*\(/i.test(expr)) {
      const args = getArgs(expr.slice(expr.indexOf("(") + 1));
      return args.reduce((acc, a) => acc + evalExpr(a), 0);
    }
    if (/^IF\s*\(/i.test(expr)) {
      const args = getArgs(expr.slice(expr.indexOf("(") + 1));
      if (args.length < 3) return 0;
      return evalCondition(args[0]) ? evalExpr(args[1]) : evalExpr(args[2]);
    }
    if (expr === '""' || expr === "''" || expr === "") return 0;

    const substituted = expr.replace(/col(\d+)/gi, (_, id) => {
      const v = colValues[Number(id)];
      return isNaN(v) ? "0" : String(v);
    });
    const n = parseFloat(substituted);
    if (!isNaN(n) && String(n) === substituted.trim()) return n;
    try {
      const r = new Function(`return (${substituted})`)();
      return typeof r === "number" && isFinite(r) ? r : 0;
    } catch {
      return 0;
    }
  }

  try {
    const result = evalExpr(formula.trim());
    return isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

export function applyFormulas(
  cells: Record<number, string>,
  columns: Column[],
): Record<number, string> {
  const result = { ...cells };
  const formulaCols = columns.filter(c => c.type === "formula" && c.formula);
  if (formulaCols.length === 0) return result;

  const buildColValues = () => {
    const cv: Record<number, number> = {};
    columns.forEach(c => {
      const v = numVal(result[c.id]);
      cv[c.id] = v ?? NaN;
    });
    return cv;
  };

  for (let pass = 0; pass < 5; pass++) {
    let changed = false;
    const colValues = buildColValues();
    formulaCols.forEach(fc => {
      const computed = evalFormula(fc.formula!, colValues);
      // Round to 2 decimals to strip float noise (e.g. 71.21000000000001 -> 71.21).
      const newVal = computed !== null ? String(Math.round(computed * 100) / 100) : "";
      if (newVal !== result[fc.id]) { result[fc.id] = newVal; changed = true; }
    });
    if (!changed) break;
  }
  return result;
}

export { evalFormula };
