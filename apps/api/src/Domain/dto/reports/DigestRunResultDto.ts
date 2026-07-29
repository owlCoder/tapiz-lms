import type { DigestRunCadence } from "../../models/DigestCadence";

/**
 * Outcome of one digest cron run (#71).
 *
 * Sent and failed are reported separately per audience so a partial failure is visible in the cron
 * log rather than hidden behind a single total — "180 sent" reads very differently from
 * "180 sent, 320 failed".
 */
export interface DigestRunResultDto {
  cadence: DigestRunCadence;
  staffSent: number;
  staffFailed: number;
  studentsSent: number;
  studentsFailed: number;
}
