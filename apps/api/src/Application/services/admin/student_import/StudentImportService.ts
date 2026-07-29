import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Err, Ok, Result } from "../../../../shared/result";
import { SALT_ROUNDS, CLIENT_URL } from "../../../../shared/config";
import type { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { IFacultyRepository } from "../../../../Domain/repositories/institution/IFacultyRepository";
import type { IEmailService, StudentCredentialsRecipient } from "../../../../Domain/ports/IEmailService";
import type { IStudentImportService } from "../../../../Domain/services/admin/IStudentImportService";
import type {
  StudentImportCommitResult,
  StudentImportPreviewResult,
  StudentImportPreviewRow,
} from "../../../../Domain/dto/admin/StudentImportDto";
import {
  ExistingStudentLookup,
  RawStudentRow,
  extractStudentRows,
  validateStudentRows,
} from "./studentRowValidation";

/**
 * Upper bound on one import. Keeps the whole operation inside a single serverless invocation:
 * one bulk insert plus a bounded number of mail batches.
 */
export const MAX_IMPORT_ROWS = 300;

/** Matches the mail service's own per-request cap. */
const MAIL_BATCH_SIZE = 100;

function generateTemporaryPassword(): string {
  return randomBytes(12).toString("base64url");
}

export class StudentImportService implements IStudentImportService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly emailService: IEmailService,
    private readonly facultyRepo?: IFacultyRepository,
  ) {}

  async preview(csv: string): Promise<Result<StudentImportPreviewResult>> {
    const validated = await this.validate(csv);
    if (!validated.ok) return validated;
    return Ok(summarize(validated.value));
  }

  async commit(
    csv: string,
    universityId: number | null,
    facultyId: number,
  ): Promise<Result<StudentImportCommitResult>> {
    /*
     * Re-validated from the raw CSV rather than from a client-submitted row set: the preview is
     * advisory only, and re-reading the file is what makes a row that was created between preview
     * and commit turn into a conflict instead of a duplicate-key crash.
     */
    const validated = await this.validate(csv);
    if (!validated.ok) return validated;
    const rows = validated.value;

    const toCreate = rows.filter((row) => row.status === "create");
    if (toCreate.length === 0) {
      return Ok({ created: 0, skipped: rows.length, emailsSent: 0, emailsFailed: 0, rows });
    }

    // Hashing is the expensive part; done once per row before a single bulk insert.
    const prepared = await Promise.all(
      toCreate.map(async (row) => {
        const temporaryPassword = generateTemporaryPassword();
        return {
          row,
          temporaryPassword,
          values: {
            smer: row.smer,
            indexNumber: Number(row.indexNumber),
            enrollmentYear: Number(row.enrollmentYear),
            lastName: row.lastName,
            firstName: row.firstName,
            email: row.email,
            passwordHash: await bcrypt.hash(temporaryPassword, SALT_ROUNDS),
            grupa: row.grupa === "" ? null : Number(row.grupa),
            universityId,
            facultyId,
            allowDuplicateIndex: false,
            // Created by a privileged user on the faculty's behalf, so there is nothing left to
            // approve — same reasoning as the single-student create path.
            isApproved: true,
            isActive: true,
          },
        };
      }),
    );

    const saved = await this.studentRepo.saveMany(prepared.map((p) => p.values));
    if (!saved.ok) return saved;

    const branding = await this.facultyBranding(facultyId);
    const delivery = await this.sendCredentials(
      prepared.map((p) => ({
        to: p.values.email,
        firstName: p.values.firstName,
        temporaryPassword: p.temporaryPassword,
      })),
      branding.name,
      branding.logoUrl,
    );

    return Ok({
      created: saved.value.length,
      skipped: rows.length - toCreate.length,
      emailsSent: delivery.sent,
      emailsFailed: delivery.failed,
      rows,
    });
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  /** Parse + validate against current DB state. Shared by preview and commit. */
  private async validate(csv: string): Promise<Result<StudentImportPreviewRow[]>> {
    const extracted = extractStudentRows(csv);
    if ("headerError" in extracted) {
      return Err(extracted.headerError, StatusByCode[ErrorCode.VALIDATION]);
    }
    if (extracted.rows.length === 0) {
      return Err("CSV nema nijedan red sa podacima", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (extracted.rows.length > MAX_IMPORT_ROWS) {
      return Err(
        `Najviše ${MAX_IMPORT_ROWS} studenata po uvozu`,
        StatusByCode[ErrorCode.VALIDATION],
      );
    }

    const lookup = await this.loadExisting(extracted.rows);
    if (!lookup.ok) return lookup;

    return Ok(validateStudentRows(extracted.rows, lookup.value, new Date().getFullYear()));
  }

  /**
   * Existing emails/index triples for just the candidates in this file — two queries total, so the
   * cost is independent of how many students the faculty already has.
   */
  private async loadExisting(rows: RawStudentRow[]): Promise<Result<ExistingStudentLookup>> {
    const emails = rows.map((r) => r.email).filter(Boolean);
    const indexTriples = rows
      .map((r) => ({
        smer: r.smer,
        indexNumber: Number(r.indexnumber),
        enrollmentYear: Number(r.enrollmentyear),
      }))
      // Unparseable rows are already errors; querying on NaN would be meaningless.
      .filter((t) => t.smer !== "" && Number.isInteger(t.indexNumber) && Number.isInteger(t.enrollmentYear));

    return this.studentRepo.findExistingIdentities(emails, indexTriples);
  }

  /**
   * Credentials go out in capped batches. Delivery failure is reported, never fatal: the accounts
   * are already created, and failing the request here would tell the admin the import did not
   * happen when it did. A student who never got the mail can still use "forgot password".
   */
  private async sendCredentials(
    recipients: StudentCredentialsRecipient[],
    facultyName: string | null,
    logoUrl: string | null,
  ): Promise<{ sent: number; failed: number }> {
    const loginUrl = `${CLIENT_URL}/login`;
    let sent = 0;
    let failed = 0;

    for (let i = 0; i < recipients.length; i += MAIL_BATCH_SIZE) {
      const chunk = recipients.slice(i, i + MAIL_BATCH_SIZE);
      try {
        const result = await this.emailService.sendStudentCredentialsBatch(
          chunk,
          loginUrl,
          facultyName,
          logoUrl,
        );
        sent += result.sent;
        failed += result.failed.length;
      } catch (error) {
        console.error("[StudentImport] credentials batch failed:", error);
        failed += chunk.length;
      }
    }

    return { sent, failed };
  }

  /** Faculty name and logo for the credentials mail. Best-effort: branding must not fail an import. */
  private async facultyBranding(facultyId: number): Promise<{ name: string | null; logoUrl: string | null }> {
    if (!this.facultyRepo) return { name: null, logoUrl: null };
    const result = await this.facultyRepo.findById(facultyId).catch(() => null);
    if (!result?.ok || !result.value) return { name: null, logoUrl: null };
    return { name: result.value.name ?? null, logoUrl: result.value.logoUrl ?? null };
  }
}

function summarize(rows: StudentImportPreviewRow[]): StudentImportPreviewResult {
  return {
    totalRows: rows.length,
    createCount: rows.filter((r) => r.status === "create").length,
    conflictCount: rows.filter((r) => r.status === "conflict").length,
    errorCount: rows.filter((r) => r.status === "error").length,
    rows,
  };
}
