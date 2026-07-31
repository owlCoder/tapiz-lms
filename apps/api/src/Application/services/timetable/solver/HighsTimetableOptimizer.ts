import { HiGHS, Model, sum, type Var } from "@bubblyworld/highs-ts";
import { MAX_DAILY_SCHOOL_HOURS_PER_GROUP, minutesToSchoolHours } from "./schedulingRules";
import type {
  SolverAssignment,
  SolverOptions,
  SolverResult,
  SolverSlot,
  TimetableOptimizer,
  TimetableProblem,
} from "./TimetableOptimizer";

/**
 * A slot's length in SCHOOL hours (časovi), which is the unit the Pravilnik's daily cap is written
 * in. Previously this returned clock hours, so a 2-školska-časa block (105 min) was charged 1.75
 * against a cap of 8 — under-counting every block and letting the model admit days the Pravilnik
 * does not (e.g. 4 x 3-hour blocks = 12 časova, charged as 11 clock hours).
 */
function slotSchoolHours(slot: SolverSlot): number {
  const [startH, startM] = slot.startTime.split(":").map(Number);
  const [endH, endM] = slot.endTime.split(":").map(Number);
  return minutesToSchoolHours(endH * 60 + endM - (startH * 60 + startM));
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Groups of slots that pairwise conflict in time (same day, overlapping intervals). Candidate slots
 * deliberately overlap — a 105-minute block may start at 11:30, 12:15, 13:00 … — so exclusivity can
 * NOT be expressed as "at most one per slotId": two different slotIds can still be the same wall
 * clock time. For each slot we emit the set of slots overlapping it, and a `<= 1` constraint is
 * posted per (set, room) / (set, instructor) / (set, group). Cliques are deduplicated, and slots
 * that overlap nothing but themselves are skipped.
 */
function buildOverlapCliques(slots: SolverSlot[]): SolverSlot[][] {
  const byDay = new Map<number, SolverSlot[]>();
  for (const slot of slots) {
    const list = byDay.get(slot.dayOfWeek) ?? [];
    list.push(slot);
    byDay.set(slot.dayOfWeek, list);
  }
  const cliques: SolverSlot[][] = [];
  const seen = new Set<string>();
  for (const [, daySlots] of byDay) {
    for (const anchor of daySlots) {
      const anchorStart = toMinutes(anchor.startTime);
      // Every slot that covers the anchor's start instant — a genuine mutual-exclusion clique
      // (they all contain that instant, so at most one of them may be occupied).
      const clique = daySlots.filter((s) => toMinutes(s.startTime) <= anchorStart && toMinutes(s.endTime) > anchorStart);
      if (clique.length < 2) continue;
      const key = clique.map((s) => s.id).sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      cliques.push(clique);
    }
  }
  return cliques;
}

/**
 * MILP adapter over @bubblyworld/highs-ts (pure WASM, zero deps — verified to init in ~18ms and
 * solve a 7000-binary-variable model in ~150ms, comfortably inside a single Vercel request; see
 * apps/api/CLAUDE.md's Vercel Serverless Constraints on why this must stay in-process and
 * synchronous rather than a worker/job-queue). One boolVar per pre-pruned `AssignmentCandidate`
 * (see candidateGeneration.ts) — never one per raw (activity, slot, room) triple, which is what
 * keeps the variable count small enough to solve in milliseconds.
 */
export class HighsTimetableOptimizer implements TimetableOptimizer {
  async solve(problem: TimetableProblem, options: SolverOptions): Promise<SolverResult> {
    const t0 = Date.now();
    const model = new Model();
    const varByCandidateId = new Map<string, Var>();
    for (const candidate of problem.candidates) {
      varByCandidateId.set(candidate.id, model.boolVar(candidate.id));
    }

    /**
     * Each occurrence is placed exactly once — OR explicitly left unscheduled via a slack variable.
     *
     * Without the slack, one impossible occurrence makes the entire model infeasible and the FM
     * gets an empty screen: HiGHS cannot report "everything except these three fit". With it, the
     * model is always feasible, and `unscheduledPenalty` (far above any soft-constraint weight, so
     * dropping a class is never traded for comfort) drives the solver to leave out as few as
     * possible. This mirrors how UniTime/FET present feasible-but-incomplete solutions instead of
     * all-or-nothing ones.
     *
     * A locked occurrence gets no slack: the FM pinned it deliberately, so silently dropping it
     * would discard an explicit instruction rather than report a conflict.
     */
    const byOccurrence = groupBy(problem.candidates, (c) => c.occurrenceId);
    const lockedOccurrences = new Set(problem.activities.filter((a) => a.locked).map((a) => a.occurrenceId));
    const unscheduledVarByOccurrence = new Map<string, Var>();
    for (const [occurrenceId, candidates] of byOccurrence) {
      const vars = candidates.map((c) => varByCandidateId.get(c.id)!);
      if (lockedOccurrences.has(occurrenceId)) {
        model.addConstraint(sum(...vars).eq(1));
        continue;
      }
      const unscheduled = model.boolVar(`unscheduled::${occurrenceId}`);
      unscheduledVarByOccurrence.set(occurrenceId, unscheduled);
      model.addConstraint(sum(...vars, unscheduled).eq(1));
    }

    // Exclusivity is posted per *overlap clique* rather than per slotId, because candidate slots
    // overlap in wall-clock time (a 105-minute block can start at 11:30, 12:15, 13:00 …). Keying on
    // slotId alone let the solver put two activities in the same room + instructor at 11:30-13:15
    // and 12:15-14:00 — different ids, same actual time.
    const cliques = buildOverlapCliques(problem.slots);
    const candidatesBySlot = groupBy(problem.candidates, (c) => c.slotId);
    // Only the instructors actually in the room constrain the timetable. A merged session's
    // formally-named extras stay free for sessions they really teach.
    const instructorsByOccurrence = new Map(
      problem.activities.map((a) => [a.occurrenceId, a.teachingInstructorIds ?? a.instructorIds]),
    );
    /**
     * The set of groups an activity physically occupies: its own group plus every DESCENDANT
     * (a lecture for "SVI" seats every sub-group), and never its ancestors. Two activities then
     * conflict iff these sets intersect — which is true for parent-vs-child in either direction
     * (the parent's set contains the child) and false for sibling-vs-sibling. `groupHierarchyIds`
     * holds ancestors + descendants, so descendants are recovered by removing the ancestors.
     */
    const expandedGroupKeys = new Map<string, number[]>(
      problem.activities.map((a) => {
        if (a.studentGroupId == null) return [a.occurrenceId, []];
        const hierarchy = a.groupHierarchyIds ?? [a.studentGroupId];
        const ancestors = new Set(a.ancestorGroupIds ?? [a.studentGroupId]);
        const selfAndDescendants = hierarchy.filter((id) => id === a.studentGroupId || !ancestors.has(id));
        const seated = selfAndDescendants.length > 0 ? selfAndDescendants : [a.studentGroupId];
        // Co-seated peers share the room, so they are occupied by this placement too.
        return [a.occurrenceId, [...new Set([...seated, ...(a.coSeatedGroupIds ?? [])])]];
      }),
    );

    let roomConstraintCount = 0;
    let instructorConstraintCount = 0;
    let groupConstraintCount = 0;
    for (const clique of cliques) {
      const byRoom = new Map<number, Var[]>();
      const byInstructor = new Map<number, Var[]>();
      const byGroup = new Map<number, Var[]>();

      for (const slot of clique) {
        for (const candidate of candidatesBySlot.get(slot.id) ?? []) {
          const variable = varByCandidateId.get(candidate.id)!;
          if (candidate.roomId != null) {
            const list = byRoom.get(candidate.roomId) ?? [];
            list.push(variable);
            byRoom.set(candidate.roomId, list);
          }
          for (const instructorId of instructorsByOccurrence.get(candidate.occurrenceId) ?? []) {
            const list = byInstructor.get(instructorId) ?? [];
            list.push(variable);
            byInstructor.set(instructorId, list);
          }
          // Register under the activity's OWN group only. Cross-level conflicts (a parent's
          // lecture vs. a child's exercise) are handled by `expandedGroupKeys` below, which is
          // asymmetric on purpose: an activity held FOR a parent group occupies all of its
          // descendants, but an activity held for a child does NOT occupy its siblings. Keying
          // both sides on the ancestor chain would make sibling exercise groups mutually
          // exclusive — they run in parallel in different rooms, which is the entire point of
          // splitting a year into groups, and forcing them apart made ordinary semesters
          // (40 activities into exactly 40 weekly blocks) infeasible.
          for (const groupId of expandedGroupKeys.get(candidate.occurrenceId) ?? []) {
            const list = byGroup.get(groupId) ?? [];
            list.push(variable);
            byGroup.set(groupId, list);
          }
        }
      }

      for (const [, vars] of byRoom) {
        if (vars.length < 2) continue;
        model.addConstraint(sum(...vars).leq(1));
        roomConstraintCount++;
      }
      for (const [, vars] of byInstructor) {
        if (vars.length < 2) continue;
        model.addConstraint(sum(...vars).leq(1));
        instructorConstraintCount++;
      }
      for (const [, vars] of byGroup) {
        if (vars.length < 2) continue;
        model.addConstraint(sum(...vars).leq(1));
        groupConstraintCount++;
      }
    }

    // Max teaching hours per day (Pravilnik Član 4.3: "Студенти могу имати највише 8 часова
    // наставе у једном дану") — a cap on what a single *student* sits through in a day.
    //
    // Charged with the same asymmetric group set as the exclusivity constraints (`expandedGroupKeys`:
    // own group + descendants), so a leaf group's daily total counts its own exercises plus every
    // ancestor-level lecture it sits in — exactly one student's day.
    //
    // Charging the ancestor chain instead would pile all sibling groups' hours onto the parent:
    // in a plain 4-subject/9-group semester that billed group 1 with 70h/week against the 5x8h
    // ceiling, making an obviously-schedulable semester infeasible.
    const slotById = new Map(problem.slots.map((s) => [s.id, s]));
    const byDayGroup = new Map<string, { candidateVar: Var; hours: number }[]>();
    for (const candidate of problem.candidates) {
      const slot = slotById.get(candidate.slotId);
      if (!slot) continue;
      for (const groupId of expandedGroupKeys.get(candidate.occurrenceId) ?? []) {
        const key = `d${slot.dayOfWeek}::g${groupId}`;
        const list = byDayGroup.get(key) ?? [];
        list.push({ candidateVar: varByCandidateId.get(candidate.id)!, hours: slotSchoolHours(slot) });
        byDayGroup.set(key, list);
      }
    }
    let dailyHoursConstraintCount = 0;
    for (const [, entries] of byDayGroup) {
      // Only constrains groups that could ever exceed the cap on this day — skip trivially-safe sets.
      const maxPossibleHours = entries.reduce((total, e) => total + e.hours, 0);
      if (maxPossibleHours <= MAX_DAILY_SCHOOL_HOURS_PER_GROUP) continue;
      const weighted = entries.map((e) => e.candidateVar.times(e.hours));
      model.addConstraint(sum(...weighted).leq(MAX_DAILY_SCHOOL_HOURS_PER_GROUP));
      dailyHoursConstraintCount++;
    }

    /**
     * Compactness: bias each group's sessions toward the middle of the teaching day.
     *
     * Without any compactness term the objective only scored individual placements, so the solver
     * was indifferent between 08:15-13:00 and 07:00 + a five-hour hole + 19:15. Measured on an
     * 8-subject/3-group semester, a group averaged 13-17 hours of dead gaps per week against 28
     * hours of teaching, with 12-hour days.
     *
     * This is deliberately a per-candidate *cost*, not an exact gap model. The textbook formulation
     * (continuous per-(group, day) window variables bounded by big-M indicator constraints, then
     * minimizing `end - start`) was implemented and measured first: it does compress the week
     * (13.8h -> 11.3h of gaps, 5 teaching days -> 4), but the big-M constraints wreck the LP
     * relaxation and HiGHS needed ~2 MINUTES to get there, against ~1s before. At the 20s budget it
     * returned 1 of 32 sessions placed — far worse than no compactness at all. Serverless has no
     * room for that, and an exact gap objective is what pushes systems like UniTime toward
     * local search rather than MILP.
     *
     * A distance-from-midday penalty is separable (one constant per existing variable, zero new
     * variables or constraints), so it costs nothing in solve time while still removing the
     * pathological 07:00 + 19:15 pairings: both extremes are expensive, so a group's sessions
     * cluster naturally.
     */
    const dayMinutes = (time: string): number => {
      const [h, m] = time.split(":").map(Number);
      return h * 60 + m;
    };
    /** Centre of the teaching day; placements are charged by their distance from it, in hours. */
    const MIDDAY_MINUTES = 13 * 60;
    const compactnessCostByCandidateId = new Map<string, number>();
    if (problem.weights.compactness > 0) {
      for (const candidate of problem.candidates) {
        const slot = slotById.get(candidate.slotId);
        if (!slot) continue;
        const centre = (dayMinutes(slot.startTime) + dayMinutes(slot.endTime)) / 2;
        const hoursFromMidday = Math.abs(centre - MIDDAY_MINUTES) / 60;
        compactnessCostByCandidateId.set(candidate.id, hoursFromMidday * problem.weights.compactness);
      }
    }

    /**
     * Leaving a class out must dominate every comfort penalty combined, or the solver would happily
     * drop a session to avoid a Saturday. Weighted above the worst case a single placement can
     * accumulate, so a scheduled-but-ugly slot always beats an unscheduled one.
     */
    const candidateCost = (candidateId: string, penalty: number): number =>
      penalty + (compactnessCostByCandidateId.get(candidateId) ?? 0);
    // Charged above the worst total a single placement can reach, compactness included, so no
    // combination of comfort costs ever makes dropping a session look cheaper than placing it.
    const worstCandidateCost = Math.max(0, ...problem.candidates.map((c) => candidateCost(c.id, c.penalty)));
    const unscheduledPenalty = 1000 * (1 + worstCandidateCost);
    const objectiveTerms = [
      ...problem.candidates
        .map((c) => ({ id: c.id, cost: candidateCost(c.id, c.penalty) }))
        .filter((c) => c.cost !== 0)
        .map((c) => varByCandidateId.get(c.id)!.times(c.cost)),
      ...[...unscheduledVarByOccurrence.values()].map((v) => v.times(unscheduledPenalty)),
    ];
    if (objectiveTerms.length > 0) {
      model.minimize(sum(...objectiveTerms));
    } else if (problem.candidates.length > 0) {
      // HiGHS requires a non-degenerate objective reference in this library's MPS writer path —
      // a zero-weight term on an arbitrary variable keeps every candidate var "alive" in the
      // model even when no soft constraints applied (e.g. all candidates score 0 penalty).
      model.minimize(varByCandidateId.get(problem.candidates[0].id)!.times(0));
    }

    const metrics = {
      candidateCount: problem.candidates.length,
      variableCount: problem.candidates.length,
      constraintCount: byOccurrence.size + roomConstraintCount + instructorConstraintCount + groupConstraintCount + dailyHoursConstraintCount,
      solvingDurationMs: 0,
    };

    // The high-level Model.solve() has no time-limit hook — it always creates its own internal
    // HiGHS instance. We instead print the model to MPS text (Model's own serialization) and
    // drive the low-level HiGHS ourselves so `setParam("time_limit", ...)` actually applies.
    const mps = model.print("mps");
    let highs: HiGHS | undefined;
    try {
      highs = await HiGHS.create({ console: { log: null, error: null } });
      highs.setParam("time_limit", Math.max(0.5, options.timeLimitMs / 1000));
      await highs.parse(mps, "mps");
      const result = await highs.solve();
      metrics.solvingDurationMs = Date.now() - t0;

      if (result.status === "infeasible" || result.status === "unbounded" || result.status === "unboundedorinfeasible") {
        return { status: "infeasible", diagnostics: [], metrics };
      }
      if (result.status === "error" || result.status === "unknown") {
        // The solver-library status is an internal detail; the FM sees a plain message instead.
        return {
          status: "error",
          diagnostics: [{
            code: "SOLVER_ERROR",
            message: "Sistem trenutno ne može da izračuna raspored. Pokušajte ponovo ili se obratite podršci.",
            entityIds: [],
            suggestions: [],
          }],
          metrics,
          cause: `HiGHS status: ${result.status}`,
        };
      }

      const values = result.solution ?? new Map<string, number>();
      const assignments: SolverAssignment[] = [];
      for (const candidate of problem.candidates) {
        const value = values.get(candidate.id) ?? 0;
        if (value > 0.5) {
          assignments.push({
            occurrenceId: candidate.occurrenceId,
            candidateId: candidate.id,
            roomId: candidate.roomId,
            slotId: candidate.slotId,
          });
        }
      }

      // Read the slack variables rather than diffing against `activities`: an occurrence with no
      // candidates at all never entered the model, and is reported separately as unplaceable.
      const assignedOccurrences = new Set(assignments.map((a) => a.occurrenceId));
      const unscheduled = [...unscheduledVarByOccurrence.keys()].filter((id) => !assignedOccurrences.has(id));

      const status = result.status === "timelimit" || result.status === "iterationlimit" ? "timelimit" : "optimal";
      return { status, assignments, unscheduled, metrics };
    } catch (err) {
      metrics.solvingDurationMs = Date.now() - t0;
      return {
        status: "error",
        // A raw JS exception message must not surface in the UI — keep it in the log line above.
        diagnostics: [{
          code: "SOLVER_EXCEPTION",
          message: "Sistem trenutno ne može da izračuna raspored. Pokušajte ponovo ili se obratite podršci.",
          entityIds: [],
          suggestions: [],
        }],
        metrics,
        cause: err instanceof Error ? err.message : "Unknown solver error",
      };
    } finally {
      highs?.free();
    }
  }
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k) ?? [];
    list.push(item);
    map.set(k, list);
  }
  return map;
}
