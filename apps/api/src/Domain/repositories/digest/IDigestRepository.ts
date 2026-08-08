import { Result } from "../../../shared/result";
import { DigestRunCadence } from "../../models/DigestCadence";

export interface DigestRecipientRow {
  id: number;
  email: string;
}

export interface StudentDigestRecipientRow extends DigestRecipientRow {
  firstName: string;
}

/** Sparse email preferences; absence is enabled to preserve existing delivery behavior. */
export interface DigestEmailPreferenceRow {
  recipientId: number;
  category: "GENERAL" | "GRADES" | "ASSIGNMENTS" | "OFFICE_HOURS" | "EXAMS";
  enabled: boolean;
}

/** An open assessment a student has not submitted, closing inside the digest's look-ahead window. */
export interface StudentDigestDeadlineRow {
  studentId: number;
  subjectName: string;
  title: string;
  closesAt: Date;
}

/** A score published inside the digest's look-back window. */
export interface StudentDigestGradeRow {
  studentId: number;
  subjectName: string;
  columnName: string;
  points: number;
  maxPoints: number | null;
}

/**
 * Read side of the digest cron (#71).
 *
 * Every method here is deliberately **set-based**: one query for the whole run, keyed by student id,
 * never one query per recipient. A digest run can cover hundreds of users against a 20-connection
 * budget, so a per-recipient fan-out would exhaust the pool. Callers group the returned rows in
 * memory.
 */
export interface IDigestRepository {
  /**
   * Active assistants whose cadence matches this run, ordered by id, starting after `afterId`.
   *
   * `afterId` is a keyset cursor, not an offset: the caller walks the whole audience in pages of
   * `limit` rather than only ever serving the first page. An `ORDER BY id`-with-`LIMIT` and no cursor
   * would make truncation *reproducible* but permanently so — recipient 501 would be skipped by every
   * run forever. Keyset rather than `OFFSET` because ids are stable and the pages must not shift if a
   * recipient is added or deactivated mid-walk.
   */
  findStaffRecipients(
    cadence: DigestRunCadence,
    limit: number,
    afterId?: number,
  ): Promise<Result<DigestRecipientRow[]>>;

  /** Active, approved students whose cadence matches this run, ordered by id. Same cursor rationale. */
  findStudentRecipients(
    cadence: DigestRunCadence,
    limit: number,
    afterId?: number,
  ): Promise<Result<StudentDigestRecipientRow[]>>;

  /** One page-wide lookup, never a query per recipient. */
  findEmailPreferences?(
    recipientRole: "student" | "assistant",
    recipientIds: number[],
  ): Promise<Result<DigestEmailPreferenceRow[]>>;

  /**
   * Quizzes closing within `windowDays` for these students, excluding ones they have already
   * attempted. One query for the whole batch.
   */
  findUpcomingDeadlines(studentIds: number[], windowDays: number): Promise<Result<StudentDigestDeadlineRow[]>>;

  /**
   * Scores written for these students within `windowDays`, on sheets visible to the student.
   * One query for the whole batch.
   */
  findRecentGrades(studentIds: number[], windowDays: number): Promise<Result<StudentDigestGradeRow[]>>;
}
