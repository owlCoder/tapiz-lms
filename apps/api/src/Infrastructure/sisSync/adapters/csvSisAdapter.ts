import { parseCsv } from "../../../shared/csv";
import type { SisAdapter, SisRosterPage } from "./sisAdapter";
import { normalizeRoster } from "./sisAdapter";

export class CsvSisAdapter implements SisAdapter {
  constructor(private readonly csv: string, private readonly fieldMapping: Record<string, string> = {}) {}

  private read(): SisRosterPage {
    const rows = parseCsv(this.csv).filter((row) => row.some((value) => value.trim() !== ""));
    if (rows.length < 2) throw new Error("SIS CSV must contain a header and at least one row");
    const headers = rows[0].map((header) => header.trim());
    const values = rows.slice(1).map((row) => {
      const value: Record<string, unknown> = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]));
      const rawEnrollments = String(value.enrollments ?? value.subjectExternalIds ?? "").trim();
      if (rawEnrollments) value.enrollments = rawEnrollments.split(/[;,]/).map((externalId) => ({ externalId: externalId.trim(), subjectExternalId: externalId.trim() })).filter((entry) => entry.externalId);
      return value;
    });
    return normalizeRoster(values, this.fieldMapping);
  }

  async test(): Promise<SisRosterPage> { return this.read(); }
  async fetch(): Promise<SisRosterPage> { return this.read(); }
}
