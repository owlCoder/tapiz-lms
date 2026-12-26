import { describe, expect, it } from "vitest";
import { gradeFor, gradeTotal } from "./gradePath";

const part = (id: number, maxPoints: number) => ({ id, type: "number", maxPoints });

describe("gradeFor", () => {
  it("follows the 51 to 91 scale", () => {
    expect([50.5, 51, 70, 71, 91, 100].map(gradeFor)).toEqual([null, 6, 7, 8, 10, 10]);
  });
});

describe("gradeTotal", () => {
  it("adds up parts worth 100 and reports what is still open", () => {
    expect(gradeTotal([part(1, 40), part(2, 60)], { 1: "31" })).toEqual({ earned: 31, open: 60 });
  });

  it("says nothing when the parts are not worth 100", () => {
    expect(gradeTotal([part(1, 40), part(2, 30)], { 1: "31" })).toBeNull();
  });

  it("takes a single formula worth 100 over the parts", () => {
    const columns = [part(1, 100), { id: 2, type: "formula", maxPoints: 100 }];
    expect(gradeTotal(columns, { 1: "80", 2: "72" })).toEqual({ earned: 72, open: null });
  });

  it("does not guess when a formula is not the total", () => {
    const columns = [part(1, 40), part(2, 60), { id: 3, type: "formula", maxPoints: 70 }];
    expect(gradeTotal(columns, { 1: "10", 3: "10" })).toBeNull();
  });
});
