export type MigrationDisposition = "migrate" | "exclude" | "review";
export type RowSelection = "all" | "linked_institution_license_chain" | "excluded" | "review";

export interface TablePolicy {
  disposition: MigrationDisposition;
  rowSelection: RowSelection;
  reason: string;
  group: string;
}

const migrate = (group: string, reason: string, rowSelection: RowSelection = "all"): TablePolicy => ({ disposition: "migrate", rowSelection, group, reason });
const exclude = (group: string, reason: string): TablePolicy => ({ disposition: "exclude", rowSelection: "excluded", group, reason });
const review = (reason = "Outside the explicitly approved migration scope; requires an explicit decision."): TablePolicy => ({
  disposition: "review",
  rowSelection: "review",
  group: "unresolved",
  reason,
});

const explicitPolicies: Record<string, TablePolicy> = {
  universities: migrate("institution", "Institution hierarchy is in scope."),
  faculties: migrate("institution", "Institution hierarchy is in scope."),
  departments: migrate("institution", "Institution hierarchy is in scope."),
  chairs: migrate("institution", "Institution hierarchy is in scope."),
  study_programs: migrate("institution", "Institution hierarchy is in scope."),
  licenses: migrate("institution_dependency", "Copy institution-linked licenses and the minimum supersedes_license_id ancestor chain required by their foreign keys; omit unrelated licenses, invoices, and audit history.", "linked_institution_license_chain"),
  assistants: migrate("users", "Assistant user accounts are in scope."),
  students: migrate("users", "Student user accounts are in scope."),
  super_admins: migrate("users", "Super-admin user accounts are in scope."),
  faculty_managers: migrate("users", "Faculty-manager user accounts are in scope."),
  webauthn_credentials: migrate("security", "User security credentials are in scope."),
  subjects: migrate("academics", "Subjects, including their embedded academic year, are in scope."),
  student_subjects: migrate("academics", "Student-subject enrollment links are in scope."),
  subject_assistants: migrate("academics", "Subject-assistant assignment links are in scope."),
  score_sheets: migrate("gradebook", "Current score sheets are in scope."),
  score_columns: migrate("gradebook", "Current score columns are in scope."),
  score_rows: migrate("gradebook", "All current score rows are in scope, including rows without a linked student."),
  score_cells: migrate("gradebook", "Current score cells are in scope."),
  plan_definitions: migrate("plans", "Plan definitions (feature gates and limits) are in scope; without them every feature-gated route is denied after cutover."),

  refresh_tokens: review("Security state is not copied: existing live sessions must not be reused after migration."),

  sheet_versions: exclude("gradebook_history", "Historical score-sheet snapshots are explicitly excluded."),
  sessions: exclude("attendance", "Sessions and attendance history are explicitly excluded."),
  attendances: exclude("attendance", "Sessions and attendance history are explicitly excluded."),
  attendance_summaries: exclude("attendance", "Attendance rollups are explicitly excluded."),
  quizzes: exclude("quiz_attempts", "Legacy quizzes and attempts are explicitly excluded."),
  quiz_questions: exclude("quiz_attempts", "Legacy quiz definition and attempt data are explicitly excluded."),
  quiz_attempts: exclude("quiz_attempts", "Legacy quizzes and attempts are explicitly excluded."),
  attempt_answers: exclude("quiz_attempts", "Legacy quizzes and attempts are explicitly excluded."),
  quiz_team_windows: exclude("quiz_attempts", "Legacy quiz availability data is explicitly excluded."),
  document_folders: exclude("documents_files", "Documents and their file-related records are explicitly excluded."),
  documents: exclude("documents_files", "Documents and their file-related records are explicitly excluded."),
  document_shares: exclude("documents_files", "Document access records are explicitly excluded with documents."),
  document_templates: exclude("documents_files", "Document templates are explicitly excluded."),
  materials: exclude("documents_files", "Materials and their file-related records are explicitly excluded."),
  material_attachments: exclude("documents_files", "Material files are explicitly excluded."),
  material_public_tokens: exclude("documents_files", "Material file access tokens are explicitly excluded."),
  post_attachments: exclude("documents_files", "Post files are explicitly excluded."),
  activity_attachments: exclude("documents_files", "Activity files are explicitly excluded."),
  submission_files: exclude("documents_files", "Submission files are explicitly excluded."),
  notifications: exclude("notifications", "Notification history is explicitly excluded."),
  notification_reads: exclude("notifications", "Notification read history is explicitly excluded."),
  activity_logs: exclude("logs", "Activity logs are explicitly excluded."),
  audit_logs: exclude("logs", "Audit logs are explicitly excluded."),
  login_events: exclude("logs", "Login event history is explicitly excluded."),
};

export function policyForTable(tableName: string): TablePolicy {
  return explicitPolicies[tableName] ?? review();
}

export function assertPolicyCoverage(tableNames: string[]): void {
  const duplicates = tableNames.filter((name, index) => tableNames.indexOf(name) !== index);
  if (duplicates.length) throw new Error(`Duplicate table names in inventory: ${[...new Set(duplicates)].join(", ")}`);
  for (const name of tableNames) {
    const policy = policyForTable(name);
    if (!policy || !["migrate", "exclude", "review"].includes(policy.disposition)) {
      throw new Error(`Missing migration policy for table: ${name}`);
    }
  }
  for (const name of Object.keys(explicitPolicies)) {
    if (!tableNames.includes(name)) throw new Error(`Policy refers to a table missing from Drizzle schema: ${name}`);
  }
}

export function getSemanticLinks(): Array<{ sourceTable: string; sourceColumn: string; targetTable: string; targetColumn: string; note: string }> {
  return [
    { sourceTable: "score_rows", sourceColumn: "studentId", targetTable: "students", targetColumn: "id", note: "Legacy/optional row identity; no FK is declared and unlinked rows remain in migration scope." },
    { sourceTable: "quizzes", sourceColumn: "scoreColumnId", targetTable: "score_columns", targetColumn: "id", note: "Quiz grade-sync pointer; no FK is declared; quizzes are excluded." },
    { sourceTable: "practical_activities", sourceColumn: "scoreColumnId", targetTable: "score_columns", targetColumn: "id", note: "Practical grade-sync pointer; no FK is declared; source table requires review." },
    { sourceTable: "project_teams", sourceColumn: "scoreColumnId", targetTable: "score_columns", targetColumn: "id", note: "Team grade pointer; no FK is declared; source table requires review." },
    { sourceTable: "score_columns", sourceColumn: "formula", targetTable: "score_columns", targetColumn: "id", note: "Formula is opaque text and may refer to other score columns; references are not represented by FKs." },
  ];
}
