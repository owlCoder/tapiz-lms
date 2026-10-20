import { createHash } from "node:crypto";

export interface CodecColumn {
  name: string;
  type: string;
  nullable: boolean;
  hasDefault: boolean;
  primaryKey: boolean;
  unique: boolean;
  uniqueName?: string;
  isArray?: boolean;
  enumValues?: string[];
}

export interface CodecTable {
  name: string;
  schema: string;
  columns: CodecColumn[];
  primaryKey: string[];
}

export type RowBackend = "postgres" | "mysql";

export interface TableDigest {
  schema: string;
  table: string;
  rowCount: number;
  sha256: string;
}

export interface TableComparison {
  schema: string;
  table: string;
  sourceRows: number;
  targetRows: number;
  matches: boolean;
}

type TaggedValue = [tag: string, value?: unknown];
type CanonicalRow = Record<string, TaggedValue>;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}(?::?\d{2})?)?$/;
const JSON_NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

function assertDate(year: number, month: number, day: number, label: string): void {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > days[month - 1]) {
    throw new Error(`Invalid ${label} calendar date`);
  }
}

function canonicalDate(value: unknown, column: string): string {
  if (typeof value !== "string") throw new Error(`${column} must be an ISO date string`);
  const match = ISO_DATE.exec(value);
  if (!match) throw new Error(`${column} must use YYYY-MM-DD date format`);
  assertDate(Number(match[1]), Number(match[2]), Number(match[3]), column);
  return value;
}

function isUtcZone(zone: string | undefined): boolean {
  if (zone === undefined || zone === "Z") return true;
  return /^(?:\+00(?::?00)?|-00(?::?00)?)$/.test(zone);
}

export function canonicalTimestamp(value: unknown, column: CodecColumn, backend: RowBackend): string {
  if (typeof value !== "string") throw new Error(`${column.name} must be a timestamp string`);
  const match = TIMESTAMP.exec(value);
  if (!match) throw new Error(`${column.name} has an invalid timestamp format`);
  const [, year, month, day, hour, minute, second, fractional = "", zone] = match;
  assertDate(Number(year), Number(month), Number(day), column.name);
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) throw new Error(`${column.name} has an invalid time`);
  const type = column.type.toLowerCase();
  if (backend === "postgres" && type.includes("with time zone") && zone === undefined) throw new Error(`${column.name} must include its UTC timezone`);
  if (backend === "postgres" && type.includes("without time zone") && zone !== undefined) throw new Error(`${column.name} must not include a timezone`);
  if (backend === "postgres" && !isUtcZone(zone)) throw new Error(`${column.name} must be UTC; offset ${zone} is not supported`);
  if (backend === "mysql" && zone !== undefined) throw new Error(`${column.name} MySQL value must be a timezone-less DATETIME string`);
  return `${year}-${month}-${day} ${hour}:${minute}:${second}.${fractional.padEnd(6, "0")}`;
}

function canonicalJson(value: unknown, column: string): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || Object.is(value, -0)) {
      throw new Error(`${column} contains a JSON number that cannot be preserved losslessly; only safe integer JSON numbers are supported`);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => canonicalJson(item, column));
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return Object.fromEntries(entries.map(([key, item]) => [key, canonicalJson(item, column)]));
  }
  throw new Error(`${column} contains a value that is not JSON-compatible`);
}

/** Parses raw JSON only after checking numeric tokens before JSON.parse can round them. */
export function parseSafeJson(raw: string): unknown {
  let inString = false;
  let escaped = false;
  for (let index = 0; index < raw.length; index += 1) {
    const character = raw[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
      continue;
    }
    if (character === "-" || (character >= "0" && character <= "9")) {
      JSON_NUMBER.lastIndex = index;
      const match = JSON_NUMBER.exec(raw);
      if (!match) continue;
      const token = match[0];
      if (/[.eE]/.test(token)) throw new Error("JSON contains a fractional or exponent number that cannot be preserved exactly");
      const parsed = Number(token);
      if (!Number.isSafeInteger(parsed) || (Object.is(parsed, -0) && token.startsWith("-"))) {
        throw new Error("JSON contains an integer outside the exact JavaScript safe range");
      }
      index = JSON_NUMBER.lastIndex - 1;
    }
  }
  return JSON.parse(raw) as unknown;
}

function taggedValue(column: CodecColumn, value: unknown, backend: RowBackend): TaggedValue {
  if (value === null) {
    if (!column.nullable) throw new Error(`${column.name} is NULL but the schema requires a value`);
    return ["null"];
  }
  if (value === undefined) throw new Error(`${column.name} is missing or undefined`);
  const type = column.type.toLowerCase();
  if (column.isArray || type.endsWith("[]")) throw new Error(`${column.name} uses an unsupported array type`);
  if (type === "json" || type === "jsonb") return ["json", canonicalJson(value, column.name)];
  if (type.startsWith("timestamp")) return ["timestamp", canonicalTimestamp(value, column, backend)];
  if (type === "date") return ["date", canonicalDate(value, column.name)];
  if (type === "boolean" || type === "bool") {
    if (value === true || value === 1) return ["boolean", true];
    if (value === false || value === 0) return ["boolean", false];
    throw new Error(`${column.name} must be a boolean or numeric 0/1`);
  }
  if (type === "bigint" || type === "bigserial") {
    if (typeof value === "bigint") return ["bigint", value.toString()];
    if (typeof value === "string" && /^-?\d+$/.test(value)) return ["bigint", BigInt(value).toString()];
    if (typeof value === "number" && Number.isSafeInteger(value)) return ["bigint", BigInt(value).toString()];
    throw new Error(`${column.name} must be an exact integer string or safe integer`);
  }
  if (/^(?:smallint|integer|int|serial|smallserial)$/.test(type)) {
    if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new Error(`${column.name} must be a safe integer number`);
    return ["integer", value.toString()];
  }
  if (/^(?:double precision|real|float)/.test(type)) {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${column.name} must be a finite numeric value`);
    return ["number", Object.is(value, -0) ? "-0" : value.toString()];
  }
  if (!(column.enumValues && column.enumValues.length > 0) && !/^(?:text|varchar(?:\(\d+\))?|character varying(?:\(\d+\))?|char(?:\(\d+\))?|character(?:\(\d+\))?)$/.test(type)) {
    throw new Error(`${column.name} uses unsupported type ${column.type}`);
  }
  if (typeof value !== "string") throw new Error(`${column.name} (${column.type}) must be a string`);
  if (column.enumValues && !column.enumValues.includes(value)) throw new Error(`${column.name} is outside the declared enum`);
  return ["string", value];
}

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

function normalizeRows(table: CodecTable, rows: Array<Record<string, unknown>>, backend: RowBackend): CanonicalRow[] {
  if (table.columns.length === 0) throw new Error(`${table.schema}.${table.name} has no metadata columns`);
  if (table.primaryKey.length === 0) throw new Error(`${table.schema}.${table.name} has no primary key for lossless row matching`);
  const expected = new Set(table.columns.map((column) => column.name));
  for (const key of table.primaryKey) if (!expected.has(key)) throw new Error(`${table.schema}.${table.name} primary key column ${key} is missing from metadata`);

  const normalized: Array<{ key: string; row: CanonicalRow }> = [];
  const seenKeys = new Set<string>();
  for (const row of rows) {
    const actual = Object.keys(row);
    const unknown = actual.filter((key) => !expected.has(key));
    const missing = [...expected].filter((key) => !Object.hasOwn(row, key));
    if (unknown.length || missing.length) {
      throw new Error(`${table.schema}.${table.name} row columns do not match schema (unknown=${unknown.length}, missing=${missing.length})`);
    }
    const canonical: CanonicalRow = {};
    for (const column of table.columns) canonical[column.name] = taggedValue(column, row[column.name], backend);
    const key = stableJson(table.primaryKey.map((name) => [name, canonical[name]]));
    if (seenKeys.has(key)) throw new Error(`${table.schema}.${table.name} contains duplicate primary keys`);
    seenKeys.add(key);
    normalized.push({ key, row: canonical });
  }
  return normalized.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0).map(({ row }) => row);
}

/** Creates a table-level digest. It never returns or logs row values or per-row hashes. */
export function digestRows(table: CodecTable, rows: Array<Record<string, unknown>>, backend: RowBackend): TableDigest {
  const canonicalRows = normalizeRows(table, rows, backend);
  const sha256 = createHash("sha256").update(stableJson(canonicalRows), "utf8").digest("hex");
  return { schema: table.schema, table: table.name, rowCount: rows.length, sha256 };
}

/** Converts a validated PostgreSQL value into a MySQL bind value without type coercion loss. */
export function prepareMysqlValue(column: CodecColumn, value: unknown, backend: RowBackend = "postgres"): unknown {
  const canonical = taggedValue(column, value, backend);
  switch (canonical[0]) {
    case "null": return null;
    case "timestamp":
    case "date":
    case "bigint":
    case "string": return canonical[1];
    case "boolean": return canonical[1] ? 1 : 0;
    case "integer": return Number(canonical[1]);
    case "number": return value;
    case "json": return JSON.stringify(canonical[1]);
    default: throw new Error(`Unsupported canonical type for ${column.name}`);
  }
}

/** Compares two copies by canonical full-row content and primary-key order. */
export function compareRows(
  table: CodecTable,
  sourceRows: Array<Record<string, unknown>>,
  targetRows: Array<Record<string, unknown>>,
  sourceBackend: RowBackend = "postgres",
): TableComparison {
  const sourceDigest = digestRows(table, sourceRows, sourceBackend);
  const targetDigest = digestRows(table, targetRows, "mysql");
  return {
    schema: table.schema,
    table: table.name,
    sourceRows: sourceDigest.rowCount,
    targetRows: targetDigest.rowCount,
    matches: sourceDigest.rowCount === targetDigest.rowCount && sourceDigest.sha256 === targetDigest.sha256,
  };
}

/** Returns only table names, row counts, and match flags; never keys or row values. */
export function compareTableRows(
  tables: CodecTable[],
  source: Record<string, Array<Record<string, unknown>>>,
  target: Record<string, Array<Record<string, unknown>>>,
): TableComparison[] {
  return tables.map((table) => {
    const key = `${table.schema}.${table.name}`;
    const sourceRows = source[key];
    const targetRows = target[key];
    if (!sourceRows || !targetRows) throw new Error(`Missing source or target rows for ${key}`);
    return compareRows(table, sourceRows, targetRows);
  });
}
