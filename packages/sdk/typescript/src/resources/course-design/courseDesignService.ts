import apiClient from "../../client/apiClient";

export type CourseDesignNodeKind = "syllabus" | "material" | "quiz" | "activity";
export type CourseDesignNodeKey = `${CourseDesignNodeKind}:${number}`;
export interface CourseDesignPrerequisite { from: CourseDesignNodeKey; to: CourseDesignNodeKey; minimumScorePercent: number | null }
export interface CourseDesignEstimate { nodeKey: CourseDesignNodeKey; minutes: number }
export interface CourseDesignScheduleChange { nodeKey: CourseDesignNodeKey; availableFrom?: string | null; availableUntil?: string | null }
export interface CourseDesignPlan { prerequisites: CourseDesignPrerequisite[]; estimates: CourseDesignEstimate[]; scheduleChanges: CourseDesignScheduleChange[] }
export interface CourseDesignSchedule { availableFrom: string | null; availableUntil: string | null }
export interface CourseDesignNode {
  key: CourseDesignNodeKey; kind: CourseDesignNodeKind; id: number; title: string; order: number; weekNumber: number | null; linkedMaterialCount: number;
  current: CourseDesignSchedule; planned: CourseDesignSchedule; currentEstimatedMinutes: number; plannedEstimatedMinutes: number;
  estimateSource: "manual" | "duration" | "default"; changed: boolean;
}
export interface CourseDesignEdge { from: CourseDesignNodeKey; to: CourseDesignNodeKey; type: "contains" | "sequence" | "prerequisite"; minimumScorePercent: number | null; planned: boolean }
export interface CourseDesignDiagnostic { code: "cycle" | "orphan_material" | "empty_week" | "missing_node" | "invalid_window" | "deadline_cluster" | "weekly_overload"; severity: "info" | "warning" | "critical"; nodeKeys: CourseDesignNodeKey[]; value: number | null }
export interface CourseDesignWorkloadItem { nodeKey: CourseDesignNodeKey; title: string; kind: CourseDesignNodeKind; minutes: number; deadline: string | null }
export interface CourseDesignWorkloadBucket { key: string; startsAt: string | null; endsAt: string | null; totalMinutes: number; itemCount: number; overloaded: boolean; items: CourseDesignWorkloadItem[] }
export interface CourseDesignWorkspace {
  subject: { id: number; name: string; code: string; academicYear: string }; version: number; hasDraft: boolean; draftUpdatedAt: string | null;
  nodes: CourseDesignNode[]; edges: CourseDesignEdge[]; diagnostics: CourseDesignDiagnostic[];
  workload: { overloadThresholdMinutes: number; current: CourseDesignWorkloadBucket[]; planned: CourseDesignWorkloadBucket[] };
  changes: Array<{ nodeKey: CourseDesignNodeKey; title: string; kind: CourseDesignNodeKind; fields: Array<"availableFrom" | "availableUntil" | "estimatedMinutes"> }>;
  plan: CourseDesignPlan;
}

export const courseDesignService = {
  get: (subjectId: number) => apiClient.get<CourseDesignWorkspace>(`/course-design/subjects/${subjectId}`),
  saveDraft: (subjectId: number, baseVersion: number, plan: CourseDesignPlan) => apiClient.put<CourseDesignWorkspace>(`/course-design/subjects/${subjectId}/draft`, { baseVersion, plan }),
  discardDraft: (subjectId: number) => apiClient.delete<CourseDesignWorkspace>(`/course-design/subjects/${subjectId}/draft`),
  publish: (subjectId: number) => apiClient.post<CourseDesignWorkspace>(`/course-design/subjects/${subjectId}/publish`),
};
