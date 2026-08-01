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
  /**
   * Sibling groups seated in this same session (auditorne vežbe sharing one room, "7,8,9"). Unlike
   * `groupHierarchyIds` these are peers, not relatives: they are blocked because they are physically
   * in the room, so they join the exclusivity set on both the solver and validator side.
   */
  coSeatedGroupIds?: number[];
  /**
   * Everyone recorded as teaching this session. For a merged session this includes instructors
   * named only for the record (see `teachingInstructorIds`), so it is what gets persisted and
   * printed — not what the solver treats as busy.
   */
  instructorIds: number[];
  /**
   * The subset of `instructorIds` physically present, i.e. whose time this session actually
   * occupies. Merged auditorne vežbe formally name one instructor per merged group (a ministry
   * reporting requirement) while only one of them runs the room; blocking all of them would make
   * the rest unavailable for sessions they could really teach. Omitted means "all of them".
   */
  teachingInstructorIds?: number[];
  requiredCapacity?: number;
  /** Soft room affinity. Empty/omitted means every compatible faculty room is equally preferred. */
  preferredRoomIds?: number[];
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
  /** Cost of using a compatible overflow room outside an activity's preferred room set. */
  roomOverflow: number;
  /**
   * Cost of one hour of a student group's occupied daily window (first start to last end). Drives
   * the solver to pack a group's day together instead of scattering it across gaps — set to 0 to
   * disable compactness entirely.
   */
  compactness: number;
}

export const DEFAULT_OBJECTIVE_WEIGHTS: TimetableObjectiveWeights = {
  nonPreferredSlot: 1,
  lateSlot: 2,
  saturday: 5,
  buildingChange: 3,
  roomOverflow: 2,
  // One hour of dead time costs about as much as one non-preferred placement: enough to close gaps
  // the solver was previously indifferent to, without overriding hard teacher preferences.
  compactness: 1,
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

/**
 * Occurrences the solver deliberately left out. Non-empty means the schedule is *partial*: every
 * hard constraint still holds for what was placed, but these could not be fitted. Reported instead
 * of failing the whole solve, so the FM gets a usable draft plus an explicit shortfall list.
 */
export type SolverUnscheduled = string[];

export type SolverResult =
  | { status: "optimal" | "feasible"; assignments: SolverAssignment[]; unscheduled: SolverUnscheduled; metrics: SolverMetrics }
  | { status: "infeasible"; diagnostics: SolverDiagnostic[]; metrics: SolverMetrics }
  | { status: "timelimit"; assignments: SolverAssignment[]; unscheduled: SolverUnscheduled; metrics: SolverMetrics }
  /** `cause` carries the raw solver/library detail for logs only — `diagnostics[].message` is user-facing. */
  | { status: "error"; diagnostics: SolverDiagnostic[]; metrics: SolverMetrics; cause?: string };

/** Solver abstraction — the rest of the codebase depends on this, never on a concrete MILP library. */
export interface TimetableOptimizer {
  solve(problem: TimetableProblem, options: SolverOptions): Promise<SolverResult>;
}
