function getArgs(src: string): string[] {
  const args: string[] = [];
  let depth = 0, cur = "";
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === "(") { depth++; cur += ch; }
    else if (ch === ")") {
      if (depth === 0) {
        if (cur.trim()) args.push(cur.trim());
        return args;
      }
      depth--; cur += ch;
    }
    else if (ch === "," && depth === 0) {
      args.push(cur.trim());
      cur = "";
    }
    else { cur += ch; }
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

export type CompareOp = "!=" | "==" | "<=" | ">=" | "<" | ">";

/** Two-char operators first — matching order matters when scanning ("<=" before "<"). */
export const COMPARE_OPS: readonly CompareOp[] = ["!=", "==", "<=", ">=", "<", ">"];

export function compareNumbers(op: CompareOp, left: number, right: number): boolean {
  switch (op) {
    case "!=": return left !== right;
    case "==": return left === right;
    case "<=": return left <= right;
    case ">=": return left >= right;
    case "<":  return left < right;
    case ">":  return left > right;
  }
}

function evalCondition(cond: string, colValues: Record<string, number>): boolean {
  let c = cond.trim();

  // col123 <> "" — treat as non-empty check
  c = c.replace(/col(\d+)\s*<>\s*["']{2}/gi, (_, id) => {
    const val = colValues[String(id)];
    return isNaN(val) ? "false" : "true";
  });

  for (const op of COMPARE_OPS) {
    const idx = c.indexOf(op);
    if (idx !== -1) {
      const lhs = c.slice(0, idx).trim();
      const rhs = c.slice(idx + op.length).trim();
      const left  = resolveNum(lhs, colValues);
      const right = resolveNum(rhs, colValues);
      if (left === null || right === null) return false;
      return compareNumbers(op, left, right);
    }
  }

  // Single value — truthy if non-zero number
  const v = resolveNum(c, colValues);
  return v !== null && v !== 0;
}

function resolveNum(expr: string, colValues: Record<string, number>): number | null {
  const s = expr.trim();
  const colMatch = /^col(\d+)$/i.exec(s);
  if (colMatch) {
    const v = colValues[String(colMatch[1])];
    return isNaN(v) ? null : v;
  }
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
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

export function evalFormula(formula: string, colValues: Record<string, number>): number {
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
      return evalCondition(args[0], colValues) ? evalExpr(args[1]) : evalExpr(args[2]);
    }
    if (expr === '""' || expr === "''" || expr === "") return 0;
    const substituted = expr.replace(/col(\d+)/gi, (_, id) => {
      const v = colValues[String(id)];
      return isNaN(v) ? "0" : String(v);
    });
    // Only allow digits, spaces, arithmetic operators and parentheses
    const safe = substituted.trim();
    if (!/^[\d\s\+\-\*\/\(\)\.]+$/.test(safe)) return 0;
    return safeArith(safe);
  }

  try {
    const result = evalExpr(formula.trim());
    return isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}
