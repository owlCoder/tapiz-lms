export function evalFormula(formula: string, colValues: Record<string, number>): number {
  let expr = formula;
  for (const [key, val] of Object.entries(colValues)) {
    expr = expr.replace(new RegExp(`\\bcol${key}\\b`, "g"), String(val));
  }
  expr = expr.replace(/SUM\(([^)]+)\)/gi, (_m, inner) => {
    const parts = inner.split(",").map((s: string) => {
      const k = s.trim().replace("col", "");
      return colValues[k] ?? 0;
    });
    return String(parts.reduce((a: number, b: number) => a + b, 0));
  });
  try {
    if (/^[\d\s+\-*/().]+$/.test(expr)) {
      // eslint-disable-next-line no-new-func
      return Number(new Function(`return ${expr}`)());
    }
  } catch { /* ignore */ }
  return 0;
}