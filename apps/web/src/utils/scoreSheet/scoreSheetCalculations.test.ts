import { describe, expect, it } from "vitest";
import { applyFormulas, evalFormula } from "./scoreSheetCalculations";

/**
 * Score-sheet formulas are written by an assistant and evaluated in the student-visible sheet.
 * They used to be executed with `new Function` — arbitrary JS that the formula author controlled.
 * The evaluator now runs a fixed grammar (col refs, arithmetic, comparisons, SUM/MIN/MAX/IF)
 * through a recursive-descent parser, so formulas are data, not code. The trust-boundary tests
 * below are the point of the file; the behaviour tests exist so tightening the grammar cannot
 * quietly break the documented syntax (`col7 + col8`, `IF(col7<>"", col7, "")`, `SUM()`).
 */

const cols = { 7: 5, 8: 3 };

describe("evalFormula — behaviour", () => {
  it("adds two column references", () => {
    expect(evalFormula("col7 + col8", cols)).toBe(8);
  });

  it("supports operator precedence and parentheses", () => {
    expect(evalFormula("col7 + col8 * 2", cols)).toBe(11);
    expect(evalFormula("(col7 + col8) * 2", cols)).toBe(16);
  });

  it("supports unary minus", () => {
    expect(evalFormula("-col7 + 10", cols)).toBe(5);
  });

  it("handles a bare numeric literal", () => {
    expect(evalFormula("5.5", cols)).toBe(5.5);
  });

  it("returns the SUM of its arguments", () => {
    expect(evalFormula("SUM(col7, col8, 2)", cols)).toBe(10);
  });

  it("returns MIN/MAX of its arguments", () => {
    expect(evalFormula("MIN(col7, col8)", cols)).toBe(3);
    expect(evalFormula("MAX(col7, col8)", cols)).toBe(5);
  });

  it("treats col <> \"\" as a non-empty check (documented IF idiom)", () => {
    expect(evalFormula('IF(col7<>"", col7, "")', cols)).toBe(5);
    expect(evalFormula('IF(col9<>"", col9, "")', cols)).toBe(0);
  });

  it("evaluates comparison operators in IF conditions", () => {
    expect(evalFormula("IF(col7 >= col8, col7, col8)", cols)).toBe(5);
    expect(evalFormula("IF(col7 < col8, col7, col8)", cols)).toBe(3);
  });

  it("keeps legacy single-`=` equality in conditions", () => {
    expect(evalFormula("IF(col7 = 5, 1, 0)", cols)).toBe(1);
    expect(evalFormula("IF(col7 = col8, 1, 0)", cols)).toBe(0);
  });

  it("returns 0 for empty branches and empty formulas", () => {
    expect(evalFormula('IF(col7<>"", col7, "")', cols)).toBe(5);
    expect(evalFormula("", cols)).toBe(0);
  });

  it("yields 0 for a formula the grammar cannot parse", () => {
    expect(evalFormula("col7 @@@ col8", cols)).toBe(0);
  });
});

describe("evalFormula — trust boundary", () => {
  it.each([
    "col7; alert(1)",
    "col7; (() => { globalThis.__pwned = true; return 1 })()",
    "String.constructor('alert(1)')()",
    "constructor.constructor('return 1')()",
    "process.exit(0)",
    "require('fs')",
    "fetch('https://evil.test/x')",
    "col7.toString()",
  ])("treats %s as data, not code", (formula) => {
    globalThis.__pwned = false;
    const result = evalFormula(formula, cols);
    expect(globalThis.__pwned).toBe(false);
    // The formula must not execute: it either fails the grammar (null) or computes 0/5 from col7.
    expect(result === null || result === 0 || result === 5).toBe(true);
  });

  it("never throws, whatever the formula contains", () => {
    expect(() => evalFormula("col7; throw new Error('boom')", cols)).not.toThrow();
    expect(() => evalFormula("(() => { throw new Error('x') })()", cols)).not.toThrow();
  });

  it("applyFormulas propagates the safe evaluator (no script execution)", () => {
    globalThis.__pwned = false;
    const result = applyFormulas(
      { 1: "5" },
      [
        { id: 1, type: "number", formula: "" },
        { id: 2, type: "formula", formula: "col1; (() => { globalThis.__pwned = true })()" },
      ],
    );
    expect(globalThis.__pwned).toBe(false);
    // The safe evaluator fails the grammar and yields 0 — the payload never runs.
    expect(result[2]).toBe("0");
  });

  it("applyFormulas computes and rounds a real formula", () => {
    const result = applyFormulas(
      { 1: "71.21000000000001", 2: "1" },
      [
        { id: 1, type: "number", formula: "" },
        { id: 2, type: "number", formula: "" },
        { id: 3, type: "formula", formula: "col1 + col2" },
      ],
    );
    expect(result[3]).toBe("72.21");
  });
});
