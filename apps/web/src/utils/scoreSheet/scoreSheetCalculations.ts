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

/**
 * Formula evaluation, hardened against malformed and hostile input.
 *
 * Returns a structured result so a VALID numeric zero (`{ ok: true, value: 0 }`) can never be
 * mistaken for a parse failure (`{ ok: false }`). The grammar is a strict tokenizer plus
 * recursive-descent parser with complete-input consumption: unbalanced parentheses, malformed
 * decimals, trailing junk and unknown identifiers are rejected rather than partially evaluated.
 * Resource limits (length, token count, parse depth, function argument count) bound every input.
 */
export const MAX_FORMULA_LENGTH = 1000;
export const MAX_TOKEN_COUNT = 500;
export const MAX_PARSE_DEPTH = 64;
export const MAX_FUNCTION_ARGS = 50;

export type FormulaEval =
  | { ok: true; value: number }
  | { ok: false };

type CompareOp = "!=" | "==" | "<=" | ">=" | "<>" | "<" | ">" | "=";

type FormulaToken =
  | { kind: "num"; value: number }
  | { kind: "col"; id: number }
  | { kind: "op"; op: "+" | "-" | "*" | "/" }
  | { kind: "lparen" }
  | { kind: "rparen" }
  | { kind: "comma" }
  | { kind: "fn"; name: "SUM" | "MIN" | "MAX" | "IF" }
  | { kind: "cmp"; op: CompareOp }
  | { kind: "str" };

class FormulaParseError extends Error {}

const FN_NAMES = new Set(["SUM", "MIN", "MAX", "IF"]);

function isDigit(ch: string | undefined): boolean {
  return ch !== undefined && ch >= "0" && ch <= "9";
}

function tokenizeFormula(src: string): FormulaToken[] {
  const tokens: FormulaToken[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " ") { i++; continue; }

    if (tokens.length >= MAX_TOKEN_COUNT) throw new FormulaParseError("token limit");

    const two = src.slice(i, i + 2);
    if (two === "!=" || two === "==" || two === "<=" || two === ">=" || two === "<>") {
      tokens.push({ kind: "cmp", op: two as CompareOp });
      i += 2;
      continue;
    }
    if (two === "//" || two === "/*") throw new FormulaParseError("comment");

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ kind: "op", op: ch });
      i++;
      continue;
    }
    if (ch === "(") { tokens.push({ kind: "lparen" }); i++; continue; }
    if (ch === ")") { tokens.push({ kind: "rparen" }); i++; continue; }
    if (ch === ",") { tokens.push({ kind: "comma" }); i++; continue; }
    if (ch === "<" || ch === ">") { tokens.push({ kind: "cmp", op: ch }); i++; continue; }
    if (ch === "=") { tokens.push({ kind: "cmp", op: "=" }); i++; continue; }

    if (ch === '"' || ch === "'") {
      // Only the empty-string literal is part of the grammar (`col7<>""` idiom and IF branches).
      if (src[i + 1] !== ch) throw new FormulaParseError("string");
      tokens.push({ kind: "str" });
      i += 2;
      continue;
    }

    if (isDigit(ch)) {
      let j = i;
      while (isDigit(src[j])) j++;
      if (src[j] === ".") {
        j++;
        if (!isDigit(src[j])) throw new FormulaParseError("number");
        while (isDigit(src[j])) j++;
      }
      // A second dot (1.2.3), or a letter glued to the number (1abc), is malformed.
      if (src[j] === ".") throw new FormulaParseError("number");
      if (/[A-Za-z_]/.test(src[j] ?? "")) throw new FormulaParseError("number");
      tokens.push({ kind: "num", value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      const col = /^col(\d+)$/i.exec(word);
      if (col) { tokens.push({ kind: "col", id: Number(col[1]) }); i = j; continue; }
      const upper = word.toUpperCase();
      if (FN_NAMES.has(upper)) { tokens.push({ kind: "fn", name: upper as "SUM" | "MIN" | "MAX" | "IF" }); i = j; continue; }
      throw new FormulaParseError("identifier");
    }

    throw new FormulaParseError("character");
  }
  return tokens;
}

function compareNumbers(op: Exclude<CompareOp, "<>">, left: number, right: number): boolean {
  switch (op) {
    case "!=": return left !== right;
    case "==": case "=": return left === right;
    case "<=": return left <= right;
    case ">=": return left >= right;
    case "<": return left < right;
    case ">": return left > right;
  }
}

class FormulaParser {
  private pos = 0;
  private depth = 0;

  constructor(
    private readonly tokens: FormulaToken[],
    private readonly colValues: Record<number, number>,
  ) {}

  parse(): number {
    const value = this.parseValue();
    // Complete input consumption: anything left over (`1 2`, `SUM(1,2)junk`) is an error.
    if (this.pos !== this.tokens.length) throw new FormulaParseError("trailing");
    return value;
  }

  private peek(): FormulaToken | undefined { return this.tokens[this.pos]; }

  private next(): FormulaToken {
    const t = this.tokens[this.pos];
    if (!t) throw new FormulaParseError("eof");
    this.pos++;
    return t;
  }

  private enter(): void {
    this.depth++;
    if (this.depth > MAX_PARSE_DEPTH) throw new FormulaParseError("depth");
  }
  private leave(): void { this.depth--; }

  private parseValue(): number {
    this.enter();
    try { return this.parseAddSub(); }
    finally { this.leave(); }
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    for (;;) {
      const t = this.peek();
      if (t?.kind === "op" && (t.op === "+" || t.op === "-")) {
        this.next();
        const right = this.parseMulDiv();
        left = t.op === "+" ? left + right : left - right;
      } else return left;
    }
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    for (;;) {
      const t = this.peek();
      if (t?.kind === "op" && (t.op === "*" || t.op === "/")) {
        this.next();
        const right = this.parseUnary();
        left = t.op === "*" ? left * right : right === 0 ? 0 : left / right;
      } else return left;
    }
  }

  private parseUnary(): number {
    const t = this.peek();
    if (t?.kind === "op" && (t.op === "+" || t.op === "-")) {
      this.next();
      const v = this.parseUnary();
      return t.op === "-" ? -v : v;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const t = this.next();
    switch (t.kind) {
      case "num": return t.value;
      case "col": {
        const v = this.colValues[t.id];
        return isNaN(v) ? 0 : v;
      }
      // The empty-string literal (empty IF branch) evaluates to zero.
      case "str": return 0;
      case "lparen": {
        const v = this.parseValue();
        const close = this.next();
        if (close.kind !== "rparen") throw new FormulaParseError("paren");
        return v;
      }
      case "fn": return this.parseFnCall(t.name);
      default: throw new FormulaParseError("operand");
    }
  }

  private parseFnCall(name: "SUM" | "MIN" | "MAX" | "IF"): number {
    if (this.next().kind !== "lparen") throw new FormulaParseError("call");
    if (this.peek()?.kind === "rparen") {
      this.next();
      if (name === "IF") throw new FormulaParseError("IF args");
      return 0;
    }
    const values: number[] = [];
    for (;;) {
      if (values.length >= MAX_FUNCTION_ARGS) throw new FormulaParseError("args");
      // IF's first argument is a condition; every other argument is a plain value expression.
      values.push(name === "IF" && values.length === 0 ? (this.parseCondition() ? 1 : 0) : this.parseValue());
      const t = this.next();
      if (t.kind === "rparen") break;
      if (t.kind !== "comma") throw new FormulaParseError("sep");
    }
    switch (name) {
      case "SUM": return values.reduce((a, b) => a + b, 0);
      case "MIN": return Math.min(...values);
      case "MAX": return Math.max(...values);
      case "IF":
        if (values.length !== 3) throw new FormulaParseError("IF args");
        return values[0] !== 0 ? values[1] : values[2];
    }
  }

  private parseCondition(): boolean {
    const first = this.peek();
    const after = this.tokens[this.pos + 1];
    // Documented idiom `colN<>""` (also spaced `colN <> ""`): true when the column has a value.
    // Checked before generic parsing so an EMPTY column reads as false here while arithmetic
    // (`parsePrimary`) still treats an empty column as zero.
    if (
      first?.kind === "col"
      && after?.kind === "cmp"
      && after.op === "<>"
      && this.tokens[this.pos + 2]?.kind === "str"
    ) {
      this.pos += 3;
      return !isNaN(this.colValues[first.id]);
    }

    const left = this.parseValue();
    const cmp = this.peek();
    if (cmp?.kind === "cmp") {
      this.next();
      if (cmp.op === "<>") {
        const rhs = this.next();
        if (rhs.kind !== "str") throw new FormulaParseError("<>");
        return left !== 0;
      }
      const right = this.parseValue();
      return compareNumbers(cmp.op as Exclude<CompareOp, "<>">, left, right);
    }
    return left !== 0;
  }
}

export function evalFormula(formula: string, colValues: Record<number, number>): FormulaEval {
  if (formula.length > MAX_FORMULA_LENGTH) return { ok: false };
  try {
    const tokens = tokenizeFormula(formula);
    // An empty formula is not a formula — it fails like any malformed input.
    if (tokens.length === 0) return { ok: false };
    const value = new FormulaParser(tokens, colValues).parse();
    return isFinite(value) ? { ok: true, value } : { ok: false };
  } catch {
    return { ok: false };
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
      // A parse failure leaves the cell blank — it must not be shown as a misleading 0. A VALID
      // zero (`col7 - col7`, an empty IF branch) still renders as "0".
      const newVal = computed.ok ? String(Math.round(computed.value * 100) / 100) : "";
      if (newVal !== result[fc.id]) { result[fc.id] = newVal; changed = true; }
    });
    if (!changed) break;
  }
  return result;
}
