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

  type CompareOp = "!=" | "==" | "<=" | ">=" | "<" | ">";

  /** Two-char operators first — matching order matters when scanning ("<=" before "<"). */
  const COMPARE_OPS: readonly CompareOp[] = ["!=", "==", "<=", ">=", "<", ">"];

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

  function compareNumbers(op: CompareOp, left: number, right: number): boolean {
    switch (op) {
      case "!=": return left !== right;
      case "==": return left === right;
      case "<=": return left <= right;
      case ">=": return left >= right;
      case "<":  return left < right;
      case ">":  return left > right;
    }
  }

  function resolveNum(expr: string): number | null {
    const s = expr.trim();
    const colMatch = /^col(\d+)$/i.exec(s);
    if (colMatch) {
      const v = colValues[Number(colMatch[1])];
      return isNaN(v) ? null : v;
    }
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  function evalCondition(cond: string): boolean {
    let c = cond.trim();

    // col123 <> "" — treat as non-empty check.
    c = c.replace(/col(\d+)\s*<>\s*["']{2}/gi, (_, id) => {
      const val = colValues[Number(id)];
      return isNaN(val) ? "false" : "true";
    });

    // The non-empty check resolves to the literals "true"/"false" (a value cannot be compared to an
    // empty string numerically). Preserves the truthiness the previous `new Function` path produced.
    if (c === "true") return true;
    if (c === "false") return false;

    // Legacy single `=` read as equality (the old code normalized it to `===`).
    c = c.replace(/([^!<>=])=(?!=)/g, "$1==");

    for (const op of COMPARE_OPS) {
      const idx = c.indexOf(op);
      if (idx !== -1) {
        const lhs = c.slice(0, idx).trim();
        const rhs = c.slice(idx + op.length).trim();
        const left = resolveNum(lhs);
        const right = resolveNum(rhs);
        if (left === null || right === null) return false;
        return compareNumbers(op, left, right);
      }
    }

    // Single value — truthy if non-zero number.
    const v = resolveNum(c);
    return v !== null && v !== 0;
  }

  // Recursive-descent arithmetic parser — no eval/Function.
  function safeArith(src: string): number {
    let pos = 0;
    const skip = () => { while (pos < src.length && src[pos] === " ") pos++; };

    function parseExpr(): number { return parseAddSub(); }

    function parseAddSub(): number {
      let left = parseMulDiv();
      skip();
      while (pos < src.length && (src[pos] === "+" || src[pos] === "-")) {
        const op = src[pos++];
        const right = parseMulDiv();
        left = op === "+" ? left + right : left - right;
        skip();
      }
      return left;
    }

    function parseMulDiv(): number {
      let left = parseUnary();
      skip();
      while (pos < src.length && (src[pos] === "*" || src[pos] === "/")) {
        const op = src[pos++];
        const right = parseUnary();
        left = op === "*" ? left * right : right === 0 ? 0 : left / right;
        skip();
      }
      return left;
    }

    function parseUnary(): number {
      skip();
      if (src[pos] === "-") { pos++; return -parsePrimary(); }
      if (src[pos] === "+") { pos++; return parsePrimary(); }
      return parsePrimary();
    }

    function parsePrimary(): number {
      skip();
      if (src[pos] === "(") {
        pos++;
        const val = parseExpr();
        skip();
        if (src[pos] === ")") pos++;
        return val;
      }
      const start = pos;
      while (pos < src.length && /[\d.]/.test(src[pos])) pos++;
      const n = parseFloat(src.slice(start, pos));
      return isNaN(n) ? 0 : n;
    }

    const result = parseExpr();
    return isFinite(result) ? result : 0;
  }

  function evalExpr(expr: string): number {
    expr = expr.trim();
    if (/^SUM\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      return getArgs(inner).reduce((acc, p) => acc + evalExpr(p), 0);
    }
    if (/^MIN\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      const vals = getArgs(inner).map(evalExpr);
      return vals.length ? Math.min(...vals) : 0;
    }
    if (/^MAX\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      const vals = getArgs(inner).map(evalExpr);
      return vals.length ? Math.max(...vals) : 0;
    }
    if (/^IF\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      const args = getArgs(inner);
      if (args.length < 3) return 0;
      return evalCondition(args[0]) ? evalExpr(args[1]) : evalExpr(args[2]);
    }
    if (expr === '""' || expr === "''" || expr === "") return 0;

    const substituted = expr.replace(/col(\d+)/gi, (_, id) => {
      const v = colValues[Number(id)];
      return isNaN(v) ? "0" : String(v);
    });
    // Only digits, spaces, arithmetic operators and parentheses — no identifiers, no calls, so
    // nothing executable can reach the parser.
    const safe = substituted.trim();
    if (!/^[\d\s+*/().-]+$/.test(safe)) return 0;
    return safeArith(safe);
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
