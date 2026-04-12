// helper: parse comma-separated arguments respecting parentheses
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

function evalCondition(cond: string, colValues: Record<string, number>): boolean {
  let c = cond.trim();

  // Replace colN <> "" with true/false based on isNaN()
  c = c.replace(/col(\d+)\s*<>\s*["']{2}/gi, (_, id) => {
    const val = colValues[String(id)];
    return isNaN(val) ? "false" : "true";
  });

  // Replace remaining colN with their numeric values (or NaN)
  c = c.replace(/col(\d+)/gi, (_, id) => {
    const val = colValues[String(id)];
    return isNaN(val) ? "NaN" : String(val);
  });

  // Convert <> to !== and single = to ===
  c = c.replace(/<>/g, "!==");
  c = c.replace(/([^!<>=])=(?!=)/g, "$1===");

  try {
    // Safe evaluation in Node.js (no `new Function`? Use `eval` but with care)
    // Since this is backend, we can use `eval` inside a sandbox or just trust the input.
    // Alternatively, use `vm.runInNewContext` but for simplicity we use Function constructor.
    // In Node, `new Function` works fine.
    return !!new Function(`return (${c})`)();
  } catch {
    return false;
  }
}

export function evalFormula(formula: string, colValues: Record<string, number>): number {
  function evalExpr(expr: string): number {
    expr = expr.trim();
    // SUM(...)
    if (/^SUM\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      const parts = getArgs(inner);
      return parts.reduce((acc, p) => acc + evalExpr(p), 0);
    }
    // IF(cond, trueVal, falseVal)
    if (/^IF\s*\(/i.test(expr)) {
      const inner = expr.slice(expr.indexOf("(") + 1, expr.lastIndexOf(")"));
      const args = getArgs(inner);
      if (args.length < 3) return 0;
      const conditionTrue = evalCondition(args[0], colValues);
      return conditionTrue ? evalExpr(args[1]) : evalExpr(args[2]);
    }
    // Empty string or quoted empty
    if (expr === '""' || expr === "''" || expr === "") return 0;
    // Replace colN with numeric values (0 if NaN)
    const substituted = expr.replace(/col(\d+)/gi, (_, id) => {
      const v = colValues[String(id)];
      return isNaN(v) ? "0" : String(v);
    });
    // Try direct number
    const n = parseFloat(substituted);
    if (!isNaN(n) && String(n) === substituted.trim()) return Math.floor(n);
    // Arithmetic expression
    try {
      const r = new Function(`return (${substituted})`)();
      return typeof r === "number" && isFinite(r) ? r : 0;
    } catch {
      return 0;
    }
  }

  try {
    const result = evalExpr(formula.trim());
    return isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}