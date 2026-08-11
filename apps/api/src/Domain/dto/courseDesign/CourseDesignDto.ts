export type CourseDesignNodeKind = "syllabus" | "material" | "quiz" | "activity";
export type CourseDesignNodeKey = `${CourseDesignNodeKind}:${number}`;

export interface CourseDesignPrerequisite {
  from: CourseDesignNodeKey;
  to: CourseDesignNodeKey;
  minimumScorePercent: number | null;
}

export interface CourseDesignEstimate {
  nodeKey: CourseDesignNodeKey;
  minutes: number;
}

export interface CourseDesignScheduleChange {
  nodeKey: CourseDesignNodeKey;
  availableFrom?: string | null;
  availableUntil?: string | null;
}

export interface CourseDesignPlan {
  prerequisites: CourseDesignPrerequisite[];
  estimates: CourseDesignEstimate[];
  scheduleChanges: CourseDesignScheduleChange[];
}

export interface CourseDesignNodeSchedule {
  availableFrom: string | null;
  availableUntil: string | null;
}

export interface CourseDesignNodeDto {
  key: CourseDesignNodeKey;
  kind: CourseDesignNodeKind;
  id: number;
  title: string;
  order: number;
  weekNumber: number | null;
  linkedMaterialCount: number;
  current: CourseDesignNodeSchedule;
  planned: CourseDesignNodeSchedule;
  currentEstimatedMinutes: number;
  plannedEstimatedMinutes: number;
  estimateSource: "manual" | "duration" | "default";
  changed: boolean;
}

export interface CourseDesignEdgeDto {
  from: CourseDesignNodeKey;
  to: CourseDesignNodeKey;
  type: "contains" | "sequence" | "prerequisite";
  minimumScorePercent: number | null;
  planned: boolean;
}

export type CourseDesignDiagnosticCode =
  | "cycle"
  | "orphan_material"
  | "empty_week"
  | "missing_node"
  | "invalid_window"
  | "deadline_cluster"
  | "weekly_overload";

export interface CourseDesignDiagnosticDto {
  code: CourseDesignDiagnosticCode;
  severity: "info" | "warning" | "critical";
  nodeKeys: CourseDesignNodeKey[];
  value: number | null;
}

export interface CourseDesignWorkloadItemDto {
  nodeKey: CourseDesignNodeKey;
  title: string;
  kind: CourseDesignNodeKind;
  minutes: number;
  deadline: string | null;
}

export interface CourseDesignWorkloadBucketDto {
  key: string;
  startsAt: string | null;
  endsAt: string | null;
  totalMinutes: number;
  itemCount: number;
  overloaded: boolean;
  items: CourseDesignWorkloadItemDto[];
}

export interface CourseDesignChangeDto {
  nodeKey: CourseDesignNodeKey;
  title: string;
  kind: CourseDesignNodeKind;
  fields: Array<"availableFrom" | "availableUntil" | "estimatedMinutes">;
}

export interface CourseDesignWorkspaceDto {
  subject: { id: number; name: string; code: string; academicYear: string };
  version: number;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  nodes: CourseDesignNodeDto[];
  edges: CourseDesignEdgeDto[];
  diagnostics: CourseDesignDiagnosticDto[];
  workload: {
    overloadThresholdMinutes: number;
    current: CourseDesignWorkloadBucketDto[];
    planned: CourseDesignWorkloadBucketDto[];
  };
  changes: CourseDesignChangeDto[];
  plan: CourseDesignPlan;
}

export interface SaveCourseDesignDraftDto {
  baseVersion: number;
  plan: CourseDesignPlan;
}
