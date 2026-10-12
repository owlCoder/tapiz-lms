import { randomUUID } from "crypto";
import { StatusByMessageCode, MessageCode } from "../../../../shared/errorCode";
import { Err, Ok, Result, ErrCode } from "../../../../shared/result";

import { PUBLIC_CLIENT_URL } from "../../../../shared/config";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { getAppLogger } from "../../../../Infrastructure/logging/appLogger";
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
  ExistingStudentLookup, RawStudentRow, extractStudentRows, validateStudentRows
} from "./studentRowValidation";

/**
 * Upper bound on one import. Keeps the whole operation inside a single serverless invocation:
 * one bulk insert plus a bounded number of mail batches.
 *
 * Deliberately left at 300 even though removing per-row bcrypt freed ~20s of the 60s budget
 * (`vercel.json` `maxDuration`). The cap is no longer bound by hashing, but by the two costs that
 * did not change: the mail batches (300 rows = 3 requests to the mail service, each allowed up to
 * 120s by `HttpEmailService`) and the single bulk insert. Raising the cap would push the mail leg,
 * not the hashing leg, over the budget — and that leg is the one whose timeout leaves accounts
 * created but unmailed. Revisit only together with the mail service's own per-request cap.
 */
export const MAX_IMPORT_ROWS = 300;

/** Matches the mail service's own per-request cap. */
const MAIL_BATCH_SIZE = 100;

/**
 * TTL for an import's set-password token: 7 days, against the 30 min used by the self-service
 * "forgot password" flow in `StudentAccountService.requestPasswordReset`.
 *
 * The two differ because the threat models differ. A self-service reset is user-initiated: the
 * student is at the keyboard right now, so a short window costs nothing and tightly bounds the
 * value of an intercepted mail. A roster import is admin-initiated and unannounced — the student
 * had no idea the mail was coming and may open it the next morning, after a weekend, or at the
 * start of term. A 30 min token would expire unread for most of a cohort and hand the admin the
 * exact support burden this change exists to remove.
 *
 * 7 days is the shortest window that survives a normal "mail arrives Friday evening, student reads
 * it Monday" gap. It is safe to lengthen because the token is single-use (`confirmPasswordReset`
 * deletes it on redeem), unguessable (UUIDv4), and grants no access on its own: until it is
 * redeemed the account cannot authenticate at all (see `UNUSABLE_PASSWORD_HASH`), so a leaked
 * token is a race for an account that has no other way in, not an escalation over an existing one.
 * A student who lets it lapse still has self-service "forgot password".
 */
const IMPORT_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Stored in `passwordHash` for an imported student. The column is NOT NULL
 * (`Infrastructure/db/schema/auth.schema.ts`), so a placeholder is required; this one is chosen so
 * that no input can ever authenticate against it.
 *
 * Every login path compares through `bcrypt.compare` (`TokenBuilderService.comparePasswordOrDummy`,
 * `changePassword`, `deactivate`). `bcrypt.compare` parses the stored value as a bcrypt digest and
 * returns `false` — it does not throw — when it is not one; verified empirically against `"!"`,
 * `""`, a truncated `$2b$` string, and against `"!"` compared with itself, all `false`. So a value
 * that is deliberately NOT a valid bcrypt digest is unauthenticatable by construction, which is
 * strictly stronger than a random-but-well-formed hash: a random 12-byte password hashed with
 * bcrypt is merely hard to guess, whereas this cannot be matched by any input at all.
 *
 * It is a fixed constant rather than a random string on purpose. Randomness would buy nothing here
 * (there is no preimage to protect) and generating it per row would reintroduce per-row work. It is
 * also greppable, so an unredeemed import account is identifiable in the DB.
 *
 * Not produced by bcrypt: hashing anything here is exactly the ~20s cost this change removes.
 */
export const UNUSABLE_PASSWORD_HASH = "!no-login:set-password-pending";

export class StudentImportService implements IStudentImportService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly emailService: IEmailService,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly logger = getAppLogger(),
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

    /*
     * No password is generated or hashed here. The previous implementation ran one
     * `bcrypt.hash(..., 10)` per row; because bcryptjs is pure JS on the main thread, `Promise.all`
     * gave no parallelism at all — it serialised while blocking the event loop, measured at ~20s
     * for 300 rows on a dev machine and worse on Vercel's shared vCPU. That routinely blew the 60s
     * `maxDuration` *after* `saveMany` had committed, leaving students created but never mailed and
     * the admin with no way to resend. Row preparation is now pure string work.
     */
    const prepared = toCreate.map((row) => ({
      row,
      values: {
        smer: row.smer,
        indexNumber: Number(row.indexNumber),
        enrollmentYear: Number(row.enrollmentYear),
        lastName: row.lastName,
        firstName: row.firstName,
        email: row.email,
        // Unauthenticatable placeholder — the student sets the real password via the mailed link.
        passwordHash: UNUSABLE_PASSWORD_HASH,
        grupa: row.grupa === "" ? null : Number(row.grupa),
        universityId,
        facultyId,
        allowDuplicateIndex: false,
        // Created by a privileged user on the faculty's behalf, so there is nothing left to
        // approve — same reasoning as the single-student create path.
        isApproved: true,
        isActive: true,
      },
    }));

    const saved = await this.studentRepo.saveMany(prepared.map((p) => p.values));
    if (!saved.ok) return saved;

    /*
     * Tokens are minted only after the insert succeeded: a token for a student who does not exist
     * would resolve to USER_NOT_FOUND at redeem time, and orphaned keys would sit in Valkey for a
     * week. The reverse ordering (accounts without tokens) is the recoverable one — those students
     * can still use self-service "forgot password".
     */
    const setPasswordLinks = await this.mintSetPasswordTokens(prepared.map((p) => p.values.email));

    const branding = await this.facultyBranding(facultyId);
    const delivery = await this.sendCredentials(
      prepared.map((p) => ({
        to: p.values.email,
        firstName: p.values.firstName,
        // Field name kept for wire compatibility with the running mail service; it now carries a
        // one-time set-password URL, not a password. See `StudentCredentialsRecipient`.
        temporaryPassword: setPasswordLinks.get(p.values.email) ?? `${PUBLIC_CLIENT_URL}/forgot-password`,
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
      return Err(extracted.headerError, StatusByMessageCode[extracted.headerError.code]);
    }
    if (extracted.rows.length === 0) {
      return ErrCode(MessageCode.CSV_NO_DATA_ROWS);
    }
    if (extracted.rows.length > MAX_IMPORT_ROWS) {
      return ErrCode(MessageCode.CSV_TOO_MANY_ROWS, { max: MAX_IMPORT_ROWS });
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
   * One single-use set-password token per created student, written in a single Valkey pipeline.
   *
   * The key/value shape is deliberately identical to what
   * `StudentAccountService.requestPasswordReset` writes — `pwd-reset:${token}` holding
   * `{ email, role: "student" }` — so `confirmPasswordReset` and the existing `/reset-password`
   * page redeem an import token with no changes at all. Only the TTL differs (see
   * `IMPORT_TOKEN_TTL_SECONDS`); `confirmPasswordReset` never inspects the TTL, it only does a
   * `GET` that either finds the key or does not, so a longer TTL is transparent to it.
   *
   * Pipelined rather than 300 sequential `setex` calls: sequential round trips cost 300 × RTT, and
   * against a managed Valkey a few ms of RTT each turns into seconds of pure waiting inside the
   * same 60s budget the bcrypt loop was already exhausting. `pipeline()` (ioredis 5.11.1) writes
   * all commands in one flush and reads one batched reply, so the cost collapses to roughly one
   * round trip regardless of row count.
   *
   * Best-effort per key: a student whose `setex` failed simply gets a "forgot password" link
   * instead of a direct one. Failing the whole import here would be wrong — the accounts are
   * already committed by this point.
   */
  private async mintSetPasswordTokens(emails: string[]): Promise<Map<string, string>> {
    const links = new Map<string, string>();
    if (emails.length === 0) return links;

    try {
      const valkey = getValkeyClient();
      const pipeline = valkey.pipeline();
      const pending: { email: string; token: string }[] = [];

      for (const email of emails) {
        const token = randomUUID();
        pending.push({ email, token });
        pipeline.setex(
          `pwd-reset:${token}`,
          IMPORT_TOKEN_TTL_SECONDS,
          JSON.stringify({ email, role: "student" }),
        );
      }

      const replies = await pipeline.exec();
      pending.forEach(({ email, token }, i) => {
        // `exec()` resolves to null only if the pipeline itself was discarded; per-command errors
        // arrive as [err, result] pairs. Only a command that actually succeeded gets a link.
        const error = replies?.[i]?.[0];
        if (replies && !error) {
          links.set(email, `${PUBLIC_CLIENT_URL}/reset-password?token=${token}`);
        }
      });
    } catch (error) {
      // Valkey unreachable: every student falls back to the "forgot password" link below.
      this.logger.error("[StudentImport] minting set-password tokens failed; using recovery links", error);
    }

    return links;
  }

  /**
   * Credentials go out in capped batches. Delivery failure is reported, never fatal: the accounts
   * are already created, and failing the request here would tell the admin the import did not
   * happen when it did. A student who never got the mail can still use "forgot password" — which
   * is now the only recovery path that matters, since no password was ever generated to lose.
   */
  private async sendCredentials(
    recipients: StudentCredentialsRecipient[],
    facultyName: string | null,
    logoUrl: string | null,
  ): Promise<{ sent: number; failed: number }> {
    const loginUrl = `${PUBLIC_CLIENT_URL}/login`;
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
        this.logger.error("[StudentImport] credentials batch failed; marking the batch as undelivered", {
          batchStart: i,
          batchSize: chunk.length,
          error,
        });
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
