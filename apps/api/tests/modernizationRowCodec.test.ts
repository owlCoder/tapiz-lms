import assert from "node:assert/strict";
import test from "node:test";
import { buildSchemaInventory } from "../scripts/modernization/schemaInventory";
import { canonicalTimestamp, compareRows, compareTableRows, digestRows, parseSafeJson, prepareMysqlValue, type CodecTable } from "../scripts/modernization/rowCodec";

const table: CodecTable = {
  schema: "public",
  name: "codec_fixture",
  primaryKey: ["id"],
  columns: [
    { name: "id", type: "integer", nullable: false, hasDefault: false, primaryKey: true, unique: false },
    { name: "label", type: "varchar(100)", nullable: false, hasDefault: false, primaryKey: false, unique: false },
    { name: "empty_value", type: "text", nullable: true, hasDefault: false, primaryKey: false, unique: false },
    { name: "nullable_value", type: "text", nullable: true, hasDefault: false, primaryKey: false, unique: false },
    { name: "enabled", type: "boolean", nullable: false, hasDefault: false, primaryKey: false, unique: false },
    { name: "zero_value", type: "double precision", nullable: false, hasDefault: false, primaryKey: false, unique: false },
    { name: "created_at", type: "timestamp with time zone", nullable: false, hasDefault: false, primaryKey: false, unique: false },
    { name: "large_count", type: "bigint", nullable: false, hasDefault: false, primaryKey: false, unique: false },
    { name: "payload", type: "jsonb", nullable: false, hasDefault: false, primaryKey: false, unique: false },
  ],
};

const pgRow = {
  id: 0,
  label: "Latin čćž šđ — Кириллица Жаба  ",
  empty_value: "",
  nullable_value: null,
  enabled: true,
  zero_value: 0,
  created_at: "2026-10-20 10:11:12.123456+00",
  large_count: "900719925474099312345",
  payload: { z: ["text", 0, null], a: { second: true, first: "é" } },
};

const mysqlRow = {
  ...pgRow,
  enabled: 1,
  created_at: "2026-10-20 10:11:12.123456",
  payload: { a: { first: "é", second: true }, z: ["text", 0, null] },
};

test("canonical digest preserves microseconds, Unicode, whitespace, null/empty/zero and large bigint", () => {
  const postgres = digestRows(table, [pgRow], "postgres");
  const mysql = digestRows(table, [mysqlRow], "mysql");
  assert.equal(postgres.sha256, mysql.sha256);
  assert.equal(postgres.rowCount, 1);
  assert.equal(postgres.table, "codec_fixture");
  assert.match(postgres.sha256, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(postgres).includes("Кириллица"), false, "digest output must not contain row content");
  assert.equal(JSON.stringify(postgres).includes("900719925474099312345"), false);
});

test("rows sort by primary key and all non-key fields participate in comparison", () => {
  const secondPg = { ...pgRow, id: 2, label: "second" };
  const firstPg = { ...pgRow, id: 1, label: "first" };
  const secondMysql = { ...mysqlRow, id: 2, label: "second" };
  const firstMysql = { ...mysqlRow, id: 1, label: "first" };
  assert.equal(digestRows(table, [firstPg, secondPg], "postgres").sha256, digestRows(table, [secondMysql, firstMysql], "mysql").sha256);

  const changed = { ...mysqlRow, label: "Latin čćž šđ — Кириллица Жаба " };
  const result = compareRows(table, [pgRow], [changed]);
  assert.equal(result.matches, false, "trailing spaces are meaningful content");
  assert.deepEqual(Object.keys(result).sort(), ["matches", "schema", "sourceRows", "table", "targetRows"]);
  assert.equal(JSON.stringify(result).includes("Жаба"), false);
});

test("strict timestamp parsing rejects offset conversion and precision loss", () => {
  assert.throws(() => digestRows(table, [{ ...pgRow, created_at: "2026-10-20 12:11:12.123456+02" }], "postgres"), /must be UTC/);
  assert.throws(() => digestRows(table, [{ ...pgRow, created_at: "2026-10-20 10:11:12.1234567+00" }], "postgres"), /invalid timestamp format/);
  assert.throws(() => digestRows(table, [{ ...pgRow, created_at: "2026-10-20 10:11:12" }], "postgres"), /must include its UTC timezone/);
  assert.throws(() => digestRows(table, [{ ...mysqlRow, created_at: "2026-10-20 10:11:12.123456Z" }], "mysql"), /timezone-less DATETIME/);
  assert.throws(() => digestRows(table, [{ ...pgRow, created_at: new Date("2026-10-20T10:11:12Z") }], "postgres"), /timestamp string/);
});

test("row shape, unsafe numerics, duplicate keys, and unsupported types fail closed", () => {
  assert.throws(() => digestRows(table, [{ ...pgRow, leaked_column: "x" }], "postgres"), /columns do not match schema/);
  assert.throws(() => digestRows(table, [{ ...pgRow, payload: undefined }], "postgres"), /missing or undefined/);
  assert.throws(() => digestRows(table, [{ ...pgRow, enabled: "0" }], "postgres"), /boolean or numeric 0\/1/);
  assert.throws(() => digestRows(table, [{ ...pgRow, large_count: 9007199254740992 }], "postgres"), /exact integer string or safe integer/);
  assert.throws(() => digestRows(table, [pgRow, pgRow], "postgres"), /duplicate primary keys/);
  const binaryTable: CodecTable = { ...table, columns: [...table.columns, { name: "blob", type: "bytea", nullable: true, hasDefault: false, primaryKey: false, unique: false }] };
  assert.throws(() => digestRows(binaryTable, [{ ...pgRow, blob: "00ff" }], "postgres"), /unsupported type bytea/);
});

test("real Drizzle metadata works and table comparison returns counts and names only", () => {
  const scoreCells = buildSchemaInventory().tables.find((item) => item.name === "score_cells");
  assert.ok(scoreCells);
  const rows = [
    { id: 1, value: "", row_id: 2, column_id: 3 },
    { id: 2, value: null, row_id: 2, column_id: 4 },
  ];
  const report = compareTableRows([scoreCells], { "public.score_cells": rows }, { "public.score_cells": rows });
  assert.deepEqual(report, [{ schema: "public", table: "score_cells", sourceRows: 2, targetRows: 2, matches: true }]);
  assert.throws(() => compareTableRows([scoreCells], {}, {}), /Missing source or target rows for public.score_cells/);
});

test("safe JSON parsing rejects numeric precision loss while ignoring number-like strings", () => {
  const parsed = parseSafeJson('{ "z": "900719925474099312345 and 0.100000000000000000001", "a": [0, -7] }') as Record<string, unknown>;
  assert.equal(parsed.z, "900719925474099312345 and 0.100000000000000000001");
  assert.deepEqual(parsed.a, [0, -7]);
  assert.throws(() => parseSafeJson('{"n":9007199254740993}'), /outside the exact JavaScript safe range/);
  assert.throws(() => parseSafeJson('{"n":0.100000000000000000001}'), /fractional or exponent/);
  assert.throws(() => parseSafeJson('{"n":1e3}'), /fractional or exponent/);
  assert.throws(() => parseSafeJson('{"n":-0}'), /outside the exact JavaScript safe range/);
  assert.deepEqual(parseSafeJson('{"n": 123, "s": "quote: \\\" 0.5"}'), { n: 123, s: 'quote: " 0.5' });
});

test("MySQL bind preparation preserves supported types and validates before conversion", () => {
  const cols = new Map(table.columns.map((column) => [column.name, column]));
  assert.equal(prepareMysqlValue(cols.get("created_at")!, pgRow.created_at), "2026-10-20 10:11:12.123456");
  assert.equal(canonicalTimestamp(pgRow.created_at, cols.get("created_at")!, "postgres"), "2026-10-20 10:11:12.123456");
  assert.equal(prepareMysqlValue(cols.get("enabled")!, true), 1);
  assert.equal(prepareMysqlValue(cols.get("enabled")!, false), 0);
  assert.equal(prepareMysqlValue(cols.get("large_count")!, "900719925474099312345"), "900719925474099312345");
  assert.equal(prepareMysqlValue(cols.get("empty_value")!, ""), "");
  assert.equal(prepareMysqlValue(cols.get("nullable_value")!, null), null);
  assert.equal(prepareMysqlValue(cols.get("payload")!, parseSafeJson('{"b":2,"a":1}')), '{"a":1,"b":2}');
  assert.throws(() => prepareMysqlValue(cols.get("payload")!, parseSafeJson('{"n":9007199254740993}')), /exact JavaScript safe range/);
});
