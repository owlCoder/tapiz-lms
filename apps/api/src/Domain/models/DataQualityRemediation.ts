import { createHash } from "node:crypto";
import type { DataQualityException, DataQualityScope } from "./DataQuality";

export const DATA_QUALITY_REMEDIATION_ACTIONS = [
  "fix_student_university_from_faculty",
  "clear_subject_invalid_department_link",
  "clear_subject_invalid_study_program_link",
  "fix_api_key_to_faculty_scope",
] as const;
export type DataQualityRemediationAction = (typeof DATA_QUALITY_REMEDIATION_ACTIONS)[number];

export const DATA_QUALITY_REMEDIATION_STATUSES = ["draft", "approved", "applying", "completed", "partial_failed", "failed", "rolled_back"] as const;
export type DataQualityRemediationStatus = (typeof DATA_QUALITY_REMEDIATION_STATUSES)[number];
export const DATA_QUALITY_REMEDIATION_ITEM_STATUSES = ["preview", "applied", "failed", "rolled_back", "skipped"] as const;
export type DataQualityRemediationItemStatus = (typeof DATA_QUALITY_REMEDIATION_ITEM_STATUSES)[number];

export type RemediationSnapshot = Record<string, unknown>;

export interface DataQualityRemediationItem {
  id: number;
  runId: number;
  exceptionId: number;
  actionCode: DataQualityRemediationAction;
  status: DataQualityRemediationItemStatus;
  before: RemediationSnapshot;
  after: RemediationSnapshot;
  preconditionHash: string;
  appliedAt: Date | null;
  rolledBackAt: Date | null;
  errorCode: string | null;
  updatedAt: Date;
}

export interface DataQualityRemediationRun {
  id: number;
  universityId: number | null;
  facultyId: number | null;
  createdBy: number;
  approvedBy: number | null;
  actionCode: DataQualityRemediationAction;
  ruleVersion: string;
  status: DataQualityRemediationStatus;
  itemCount: number;
  successCount: number;
  failureCount: number;
  createdAt: Date;
  approvedAt: Date | null;
  completedAt: Date | null;
  errorCode: string | null;
  idempotencyKey: string;
}

export interface DataQualityRemediationDetails {
  run: DataQualityRemediationRun;
  items: DataQualityRemediationItem[];
}

export interface RemediationPreview {
  exception: DataQualityException;
  actionCode: DataQualityRemediationAction;
  ruleVersion: string;
  reversible: boolean;
  before: RemediationSnapshot;
  after: RemediationSnapshot;
  preconditionHash: string;
}

export interface DataQualityRemediationCreateInput {
  scope: DataQualityScope;
  exceptionIds: number[];
  actionCode: string;
  idempotencyKey: string;
}

export function remediationPreconditionHash(snapshot: RemediationSnapshot): string {
  return createHash("sha256").update(stableJson(snapshot)).digest("hex");
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>).sort().map((key) => `${JSON.stringify(key)}:${stableJson((value as Record<string, unknown>)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
