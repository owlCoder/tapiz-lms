import type { SheetFull } from "../../../shared/models/SheetFull";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { followingAcademicYear } from "../../../shared/models/courses";

type Columns = Pick<SheetFull, "columns">;

/** The server refuses a longer list in one bulk enrollment. */
const ENROLL_LIMIT = 300;

/** A student of the previous year, who may be carried into the new one. */
export interface Candidate {
  studentId: number;
  name: string;
  index: string;
}

export interface ColumnPair {
  sourceColId: number;
  targetColId: number;
}

/** Everyone enrolled in the previous year, with whoever has a row in its tables, by index. */
export function candidatesOf(enrolled: readonly StudentSubject[], sheets: readonly SheetFull[]): Candidate[] {
  const byId = new Map<number, Candidate>();
  for (const sheet of sheets) {
    for (const row of sheet.rows) {
      if (row.studentId === null) continue;
      byId.set(row.studentId, { studentId: row.studentId, name: row.studentName ?? "", index: row.indexNumber ?? "" });
    }
  }
  for (const { student } of enrolled) {
    if (byId.has(student.id)) continue;
    byId.set(student.id, {
      studentId: student.id,
      name: `${student.lastName} ${student.firstName}`,
      index: `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`,
    });
  }
  return [...byId.values()].sort((a, b) => a.index.localeCompare(b.index, undefined, { numeric: true }));
}

/** The columns in their order; formulas are computed, so their values are never carried over. */
export function orderedColumns(sheet: Columns) {
  return [...sheet.columns].sort((a, b) => a.position - b.position || a.id - b.id);
}

/**
 * Which new table is the copy of which old one. The server copies tables in the order they were
 * made, so tables of the same name are paired in that order.
 */
export function pairSheets<T extends { id: number; name: string }, U extends { id: number; name: string }>(sources: readonly T[], copies: readonly U[]): [T, U][] {
  const free = [...copies].sort((a, b) => a.id - b.id);
  return [...sources].sort((a, b) => a.id - b.id).flatMap((source) => {
    const at = free.findIndex((copy) => copy.name === source.name);
    return at < 0 ? [] : [[source, free.splice(at, 1)[0]!] as [T, U]];
  });
}

/**
 * Tables to compare between two years. Years that were linked by hand may name their tables
 * differently, so with no name in common the first of each is offered.
 */
export function comparableSheets<T extends { id: number; name: string }>(older: readonly T[], newer: readonly T[]): [T, T][] {
  const pairs = pairSheets(older, newer);
  if (pairs.length > 0 || older.length === 0 || newer.length === 0) return pairs;
  return [[older[0]!, newer[0]!]];
}

/** The chosen columns of an old table, each with the column the copy has in the same place. */
export function mapColumns(source: Columns, copy: Columns, chosen: ReadonlySet<number>): ColumnPair[] {
  const copies = orderedColumns(copy);
  return orderedColumns(source).flatMap((column, position) => {
    const target = copies[position];
    if (!chosen.has(column.id) || column.type === "formula") return [];
    // A table that no longer lines up must not receive points in the wrong column.
    if (!target || target.name !== column.name || target.type !== column.type) {
      throw new Error(`Column "${column.name}" has no matching column in the copied table`);
    }
    return [{ sourceColId: column.id, targetColId: target.id }];
  });
}

export function inChunks<T>(items: readonly T[], size = ENROLL_LIMIT): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
}

/** The years a new one can be: the five after the newest, leaving out those the course has. */
export function newYearOptions(existing: readonly string[], latest: string, current: string): string[] {
  const options: string[] = [];
  let year = followingAcademicYear(latest) ?? current;
  while (options.length < 5) {
    if (!existing.includes(year)) options.push(year);
    year = followingAcademicYear(year)!;
  }
  return options;
}
