import { test } from "node:test";
import assert from "node:assert/strict";

import { parseCsv } from "../src/shared/csv";

test("parses a simple comma-separated record", () => {
  assert.deepEqual(parseCsv("a,b,c"), [["a", "b", "c"]]);
});

test("parses multiple LF-separated records", () => {
  assert.deepEqual(parseCsv("a,b\nc,d"), [["a", "b"], ["c", "d"]]);
});

test("parses CRLF line endings", () => {
  assert.deepEqual(parseCsv("a,b\r\nc,d"), [["a", "b"], ["c", "d"]]);
});

test("handles mixed CRLF and LF", () => {
  assert.deepEqual(parseCsv("a,b\r\nc,d\ne,f"), [["a", "b"], ["c", "d"], ["e", "f"]]);
});

test("preserves commas inside quoted fields", () => {
  assert.deepEqual(parseCsv('a,"b,c",d'), [["a", "b,c", "d"]]);
});

test("unescapes doubled quotes inside quoted fields", () => {
  assert.deepEqual(parseCsv('"she said ""hi""",x'), [['she said "hi"', "x"]]);
});

test("keeps newlines that are inside quoted fields", () => {
  assert.deepEqual(parseCsv('"line1\nline2",b'), [["line1\nline2", "b"]]);
});

test("does not emit a phantom record for a single trailing newline", () => {
  assert.deepEqual(parseCsv("a,b\nc,d\n"), [["a", "b"], ["c", "d"]]);
});

test("does not emit a phantom record for a trailing CRLF", () => {
  assert.deepEqual(parseCsv("a,b\r\n"), [["a", "b"]]);
});

test("preserves empty fields", () => {
  assert.deepEqual(parseCsv("a,,c"), [["a", "", "c"]]);
});

test("supports ragged rows (different field counts)", () => {
  assert.deepEqual(parseCsv("a,b,c\nd,e"), [["a", "b", "c"], ["d", "e"]]);
});

test("treats a quoted empty field distinctly from missing", () => {
  assert.deepEqual(parseCsv('"",a'), [["", "a"]]);
});

test("returns empty array for empty input", () => {
  assert.deepEqual(parseCsv(""), []);
});
