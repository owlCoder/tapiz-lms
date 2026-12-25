import type { DataQualityException } from "../../../Domain/models/DataQuality";
import { DATA_QUALITY_REMEDIATION_ACTIONS, type DataQualityRemediationAction } from "../../../Domain/models/DataQualityRemediation";

export const REMEDIATION_RULE_VERSION = "2026-08-10.1";

export { DATA_QUALITY_REMEDIATION_ACTIONS };

export interface DataQualityRemediationRule {
  actionCode: DataQualityRemediationAction;
  checkCode: string;
  entityType: string;
  description: string;
  reversible: boolean;
  manualOnly: boolean;
}

export const DATA_QUALITY_REMEDIATION_CATALOG: readonly DataQualityRemediationRule[] = [
  { actionCode: "fix_student_university_from_faculty", checkCode: "student_ownership_mismatch", entityType: "student", description: "Set the student's university to the university owning the student's faculty.", reversible: true, manualOnly: false },
  { actionCode: "clear_subject_invalid_department_link", checkCode: "subject_ownership_mismatch", entityType: "subject", description: "Remove a department link when the department is outside the subject assistant's faculty.", reversible: true, manualOnly: false },
  { actionCode: "clear_subject_invalid_study_program_link", checkCode: "subject_ownership_mismatch", entityType: "subject", description: "Remove a study-program link when the program is outside the subject assistant's faculty.", reversible: true, manualOnly: false },
  { actionCode: "fix_api_key_to_faculty_scope", checkCode: "malformed_api_key_binding", entityType: "api_key", description: "Keep the validated faculty scope and clear a matching university scope.", reversible: true, manualOnly: false },
];

export function getRemediationRule(actionCode: string): DataQualityRemediationRule | null {
  return DATA_QUALITY_REMEDIATION_CATALOG.find((rule) => rule.actionCode === actionCode) ?? null;
}

export function ruleSupportsException(rule: DataQualityRemediationRule, exception: DataQualityException): boolean {
  return rule.checkCode === exception.checkCode && rule.entityType === exception.entityType;
}

/** Duplicate email/index findings intentionally have no catalog entry and remain manual-only. */
export function isManualOnlyDataQualityCheck(checkCode: string): boolean {
  return checkCode === "duplicate_student_email" || checkCode === "duplicate_student_index";
}
