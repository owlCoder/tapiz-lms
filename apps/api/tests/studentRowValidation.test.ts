import { test } from "node:test";
import assert from "node:assert/strict";

import type {
  ExistingStudentLookup,
} from "../src/Application/services/admin/student_import/studentRowValidation";
import { MessageCode } from "../src/shared/errorCode";

/*
 * The validator reads the allowed-domain list from shared config at module load, and that module
 * also requires JWT_SECRET. Both are set here and the module is loaded with `require` afterwards,
 * because a static import would be hoisted above these assignments and fail. Pinning the domain
 * list keeps the expectations independent of ambient env.
 */
process.env.JWT_SECRET = "test-secret";
process.env.ALLOWED_STUDENT_EMAIL_SUFFIXES = "ac.rs,edu.rs";

const { extractStudentRows, indexKey, validateStudentRows } =
  require("../src/Application/services/admin/student_import/studentRowValidation") as typeof import("../src/Application/services/admin/student_import/studentRowValidation");

const CURRENT_YEAR = 2026;

const HEADER = "firstName,lastName,email,smer,indexNumber,enrollmentYear,grupa";

function emptyLookup(): ExistingStudentLookup {
  return { emails: new Set(), indexKeys: new Set() };
}

function rowsOf(csv: string) {
  const result = extractStudentRows(csv);
  assert.ok(!("headerError" in result), "expected the CSV header to parse");
  return result.rows;
}

/** One valid row, with individual fields overridable. */
function csvWith(overrides: Partial<Record<string, string>> = {}): string {
  const row = {
    firstName: "Mila",
    lastName: "Jovic",
    email: "mila@student.ac.rs",
    smer: "PR",
    indexNumber: "42",
    enrollmentYear: "2024",
    grupa: "3",
    ...overrides,
  };
  return `${HEADER}\n${row.firstName},${row.lastName},${row.email},${row.smer},${row.indexNumber},${row.enrollmentYear},${row.grupa}`;
}

function validateCsv(csv: string, lookup: ExistingStudentLookup = emptyLookup()) {
  return validateStudentRows(rowsOf(csv), lookup, CURRENT_YEAR);
}

// ── extractStudentRows ─────────────────────────────────────────────────────────

test("extractStudentRows matches headers case-insensitively and in any order", () => {
  const result = extractStudentRows(
    "EMAIL,SMER,IndexNumber,enrollmentyear,LastName,firstName\na@b.ac.rs,PR,1,2024,Jovic,Mila",
  );
  assert.ok(!("headerError" in result));
  assert.equal(result.rows[0].firstname, "Mila");
  assert.equal(result.rows[0].email, "a@b.ac.rs");
  assert.equal(result.rows[0].smer, "PR");
});

test("extractStudentRows reports which required columns are missing", () => {
  const result = extractStudentRows("firstName,lastName\nMila,Jovic");
  assert.ok("headerError" in result);
  // The missing column names ride in `params` rather than in a prose sentence, so the frontend
  // can name them in the user's own language.
  assert.equal(result.headerError.code, MessageCode.CSV_MISSING_COLUMNS);
  assert.match(String(result.headerError.params?.columns), /email/);
});

test("extractStudentRows treats grupa as optional", () => {
  const result = extractStudentRows(
    "firstName,lastName,email,smer,indexNumber,enrollmentYear\nMila,Jovic,a@b.ac.rs,PR,1,2024",
  );
  assert.ok(!("headerError" in result));
  assert.equal(result.rows[0].grupa, "");
});

test("extractStudentRows reports an empty CSV", () => {
  assert.ok("headerError" in extractStudentRows(""));
});

// ── happy path ─────────────────────────────────────────────────────────────────

test("a valid row is marked for creation", () => {
  const [row] = validateCsv(csvWith());
  assert.equal(row.status, "create");
  assert.equal(row.code, undefined);
  assert.equal(row.email, "mila@student.ac.rs");
});

test("a row with no grupa is still valid", () => {
  const [row] = validateCsv(csvWith({ grupa: "" }));
  assert.equal(row.status, "create");
});

// ── field validation, mirroring register() ─────────────────────────────────────

test("a missing required field is an error", () => {
  const [row] = validateCsv(csvWith({ lastName: "" }));
  assert.equal(row.status, "error");
  assert.equal(row.code, "MISSING_FIELD");
});

test("a malformed email is rejected before the domain check", () => {
  const [row] = validateCsv(csvWith({ email: "not-an-email" }));
  assert.equal(row.status, "error");
  assert.equal(row.code, "EMAIL_INVALID");
});

test("a non-academic email domain is rejected", () => {
  const [row] = validateCsv(csvWith({ email: "mila@gmail.com" }));
  assert.equal(row.status, "error");
  assert.equal(row.code, "EMAIL_DOMAIN_RESTRICTED");
});

test("an index outside 1..300 is rejected at both ends", () => {
  assert.equal(validateCsv(csvWith({ indexNumber: "0" }))[0].code, "INDEX_RANGE_INVALID");
  assert.equal(validateCsv(csvWith({ indexNumber: "301" }))[0].code, "INDEX_RANGE_INVALID");
});

test("a non-numeric index is reported distinctly from an out-of-range one", () => {
  const [row] = validateCsv(csvWith({ indexNumber: "abc" }));
  assert.equal(row.code, "INDEX_NOT_A_NUMBER");
});

test("an enrollment year before 2012 or in the future is rejected", () => {
  assert.equal(validateCsv(csvWith({ enrollmentYear: "2011" }))[0].code, "ENROLLMENT_YEAR_INVALID");
  assert.equal(
    validateCsv(csvWith({ enrollmentYear: String(CURRENT_YEAR + 1) }))[0].code,
    "ENROLLMENT_YEAR_INVALID",
  );
});

test("the current year is an accepted enrollment year", () => {
  const [row] = validateCsv(csvWith({ enrollmentYear: String(CURRENT_YEAR) }));
  assert.equal(row.status, "create");
});

test("a group outside 1..100 is rejected", () => {
  assert.equal(validateCsv(csvWith({ grupa: "0" }))[0].code, "GROUP_RANGE_INVALID");
  assert.equal(validateCsv(csvWith({ grupa: "101" }))[0].code, "GROUP_RANGE_INVALID");
});

// ── conflicts against existing students ────────────────────────────────────────

test("an email already in use is a conflict, not an error", () => {
  const lookup: ExistingStudentLookup = {
    emails: new Set(["mila@student.ac.rs"]),
    indexKeys: new Set(),
  };
  const [row] = validateCsv(csvWith(), lookup);
  assert.equal(row.status, "conflict");
  assert.equal(row.code, "EMAIL_ALREADY_IN_USE");
});

test("email matching ignores case", () => {
  const lookup: ExistingStudentLookup = {
    emails: new Set(["mila@student.ac.rs"]),
    indexKeys: new Set(),
  };
  const [row] = validateCsv(csvWith({ email: "MILA@STUDENT.AC.RS" }), lookup);
  assert.equal(row.code, "EMAIL_ALREADY_IN_USE");
});

test("an index triple already registered is a conflict", () => {
  const lookup: ExistingStudentLookup = {
    emails: new Set(),
    indexKeys: new Set([indexKey("PR", 42, 2024)]),
  };
  const [row] = validateCsv(csvWith(), lookup);
  assert.equal(row.status, "conflict");
  assert.equal(row.code, "INDEX_ALREADY_REGISTERED");
});

test("the same index in a different year is not a conflict", () => {
  const lookup: ExistingStudentLookup = {
    emails: new Set(),
    indexKeys: new Set([indexKey("PR", 42, 2023)]),
  };
  const [row] = validateCsv(csvWith({ enrollmentYear: "2024" }), lookup);
  assert.equal(row.status, "create");
});

// ── duplicates within the file ─────────────────────────────────────────────────

test("a repeated email inside the file marks only the later row", () => {
  const csv = [
    HEADER,
    "Mila,Jovic,dup@student.ac.rs,PR,42,2024,1",
    "Ana,Peric,dup@student.ac.rs,PR,43,2024,1",
  ].join("\n");
  const rows = validateCsv(csv);
  assert.equal(rows[0].status, "create");
  assert.equal(rows[1].status, "error");
  assert.equal(rows[1].code, "DUPLICATE_IN_FILE");
});

test("a repeated index triple inside the file marks only the later row", () => {
  const csv = [
    HEADER,
    "Mila,Jovic,a@student.ac.rs,PR,42,2024,1",
    "Ana,Peric,b@student.ac.rs,PR,42,2024,1",
  ].join("\n");
  const rows = validateCsv(csv);
  assert.equal(rows[0].status, "create");
  assert.equal(rows[1].code, "DUPLICATE_IN_FILE");
});

test("an invalid row does not reserve its identity for later rows", () => {
  // The first row is rejected for a bad year, so the second must still be creatable
  // rather than inheriting a DUPLICATE_IN_FILE from a row that was never going to exist.
  const csv = [
    HEADER,
    "Mila,Jovic,a@student.ac.rs,PR,42,1999,1",
    "Mila,Jovic,a@student.ac.rs,PR,42,2024,1",
  ].join("\n");
  const rows = validateCsv(csv);
  assert.equal(rows[0].code, "ENROLLMENT_YEAR_INVALID");
  assert.equal(rows[1].status, "create");
});

// ── indexKey ───────────────────────────────────────────────────────────────────

test("indexKey normalizes smer casing and surrounding space", () => {
  assert.equal(indexKey("  pr ", 42, 2024), indexKey("PR", 42, 2024));
});
