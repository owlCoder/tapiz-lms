import type { TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";

/** One weekly candidate slot the solver may place an activity into. */
export interface SolverSlot {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

/** One activity occurrence to be scheduled — corresponds to one `timetableEntries` row once placed. */
export interface SolverActivity {
  /** Stable id for this occurrence within one solve (e.g. `${subjectId}-${sessionType}-${groupIndex}`). */
  occurrenceId: string;
  subjectId: number;
  sessionType: TimetableSessionType;
  /**
   * School hours this occurrence occupies in one weekly block (from the subject's fond). The
   * occurrence may only be placed into slots whose duration matches `schoolHoursToMinutes(this)`.
   */
  schoolHours: number;
  groupLabel: string;
  /** Structured group this occurrence belongs to, if the FM has set one up. Drives hierarchy-aware exclusivity. */
  studentGroupId?: number;
  /**
   * `studentGroupId` plus all its ancestors AND descendants — used by the post-solve validator to
   * decide whether two placements share students.
   */
  groupHierarchyIds?: number[];
  /**
   * `studentGroupId` plus its ancestors only (no descendants). This is what slot-exclusivity keys
   * on: a parent's lecture must block its children and vice versa, but two sibling groups share an
   * ancestor without conflicting — they meet in parallel in different rooms.
   */
  ancestorGroupIds?: number[];
  instructorIds: number[];
  requiredCapacity?: number;
  /** Already-decided placement for a locked entry — when set, this occurrence's candidate is fixed, not solved for. */
  locked?: { roomId: number | null; slotId: string };
}

/** One `(activity, slot, room)` combination the solver may choose — pre-pruned by `candidateGeneration`. */
export interface AssignmentCandidate {
  id: string;
  occurrenceId: string;
  roomId: number | null;
  slotId: string;
  /** Linear penalty contribution if this candidate is chosen (sum of soft-constraint weights that apply to it). */
  penalty: number;
}

export interface TimetableObjectiveWeights {
  nonPreferredSlot: number;
  lateSlot: number;
  saturday: number;
  buildingChange: number;
}

export const DEFAULT_OBJECTIVE_WEIGHTS: TimetableObjectiveWeights = {
  nonPreferredSlot: 1,
  lateSlot: 2,
  saturday: 5,
  buildingChange: 3,
};

export interface TimetableProblem {
  slots: SolverSlot[];
  activities: SolverActivity[];
  candidates: AssignmentCandidate[];
  weights: TimetableObjectiveWeights;
}

export interface SolverOptions {
  timeLimitMs: number;
}

export interface SolverAssignment {
  occurrenceId: string;
  candidateId: string;
  roomId: number | null;
  slotId: string;
}

export interface SolverDiagnostic {
  code: string;
  message: string;
  entityIds: string[];
  suggestions: string[];
}

export interface SolverMetrics {
  candidateCount: number;
  variableCount: number;
  constraintCount: number;
  solvingDurationMs: number;
}

export type SolverResult =
  | { status: "optimal" | "feasible"; assignments: SolverAssignment[]; metrics: SolverMetrics }
  | { status: "infeasible"; diagnostics: SolverDiagnostic[]; metrics: SolverMetrics }
  | { status: "timelimit"; assignments: SolverAssignment[]; metrics: SolverMetrics }
  /** `cause` carries the raw solver/library detail for logs only — `diagnostics[].message` is user-facing. */
  | { status: "error"; diagnostics: SolverDiagnostic[]; metrics: SolverMetrics; cause?: string };

/** Solver abstraction — the rest of the codebase depends on this, never on a concrete MILP library. */
export interface TimetableOptimizer {
  solve(problem: TimetableProblem, options: SolverOptions): Promise<SolverResult>;
}
