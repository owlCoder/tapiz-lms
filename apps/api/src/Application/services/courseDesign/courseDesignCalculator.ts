import type {
  CourseDesignChangeDto,
  CourseDesignDiagnosticDto,
  CourseDesignEdgeDto,
  CourseDesignEstimate,
  CourseDesignNodeDto,
  CourseDesignNodeKey,
  CourseDesignPlan,
  CourseDesignWorkloadBucketDto,
  CourseDesignWorkspaceDto,
} from "../../../Domain/dto/courseDesign/CourseDesignDto";
import type { CoursePreviewContent } from "../../../Domain/repositories/coursePreview/ICoursePreviewRepository";
import type { CourseDesignStoredState } from "../../../Domain/repositories/courseDesign/ICourseDesignRepository";

export const COURSE_WORKLOAD_OVERLOAD_MINUTES = 8 * 60;
const DEFAULT_MINUTES = { syllabus: 0, material: 45, quiz: 30, activity: 120 } as const;

export function buildCourseDesignWorkspace(content: CoursePreviewContent, state: CourseDesignStoredState): CourseDesignWorkspaceDto | null {
  if (!content.subject) return null;
  const activePlan = state.draftPlan ?? state.publishedPlan;
  const currentNodes = buildNodes(content, state.publishedPlan, state.publishedPlan, false);
  const nodes = buildNodes(content, activePlan, state.publishedPlan, state.draftPlan !== null);
  const nodeKeys = new Set(nodes.map((node) => node.key));
  const edges = buildEdges(content, activePlan, state.draftPlan !== null);
  const diagnostics = buildDiagnostics(content, nodes, edges, nodeKeys);
  return {
    subject: content.subject,
    version: state.version,
    hasDraft: state.draftPlan !== null,
    draftUpdatedAt: state.draftUpdatedAt?.toISOString() ?? null,
    nodes,
    edges,
    diagnostics,
    workload: {
      overloadThresholdMinutes: COURSE_WORKLOAD_OVERLOAD_MINUTES,
      current: buildWorkload(currentNodes, false),
      planned: buildWorkload(nodes, true),
    },
    changes: buildChanges(currentNodes, nodes),
    plan: activePlan,
  };
}

function buildNodes(content: CoursePreviewContent, plan: CourseDesignPlan, publishedPlan: CourseDesignPlan, planned: boolean): CourseDesignNodeDto[] {
  const estimates = new Map(plan.estimates.map((entry) => [entry.nodeKey, entry.minutes]));
  const currentEstimates = new Map(publishedPlan.estimates.map((entry) => [entry.nodeKey, entry.minutes]));
  const changes = new Map(plan.scheduleChanges.map((entry) => [entry.nodeKey, entry]));
  const materialWeek = new Map<number, number>();
  for (const week of content.syllabus) for (const materialId of week.materialIds) materialWeek.set(materialId, week.weekNumber);
  const nodes: CourseDesignNodeDto[] = [];
  for (const week of content.syllabus) nodes.push(node({
    key: `syllabus:${week.id}`, kind: "syllabus", id: week.id, title: week.title,
    order: week.weekNumber * 1000, weekNumber: week.weekNumber, linkedMaterialCount: week.materialIds.length,
    availableFrom: null, availableUntil: null, defaultMinutes: 0, estimates, currentEstimates, changes, planned,
  }));
  content.materials.forEach((material, index) => nodes.push(node({
    key: `material:${material.id}`, kind: "material", id: material.id, title: material.title,
    order: (materialWeek.get(material.id) ?? 999) * 1000 + index + 1,
    weekNumber: materialWeek.get(material.id) ?? null, linkedMaterialCount: 0,
    availableFrom: material.publishAt, availableUntil: material.expiresAt,
    defaultMinutes: DEFAULT_MINUTES.material, estimates, currentEstimates, changes, planned,
  })));
  content.quizzes.forEach((quiz, index) => nodes.push(node({
    key: `quiz:${quiz.id}`, kind: "quiz", id: quiz.id, title: quiz.title,
    order: 2_000_000 + index, weekNumber: null, linkedMaterialCount: 0,
    availableFrom: quiz.opensAt, availableUntil: quiz.closesAt,
    defaultMinutes: quiz.durationMinutes ?? DEFAULT_MINUTES.quiz, estimates, currentEstimates, changes, planned,
  })));
  content.activities.forEach((activity, index) => nodes.push(node({
    key: `activity:${activity.id}`, kind: "activity", id: activity.id, title: activity.title,
    order: 3_000_000 + index, weekNumber: null, linkedMaterialCount: 0,
    availableFrom: activity.visibleFrom ?? activity.uploadsOpenAt, availableUntil: activity.uploadsCloseAt,
    defaultMinutes: DEFAULT_MINUTES.activity, estimates, currentEstimates, changes, planned,
  })));
  return nodes.sort((a, b) => a.order - b.order);
}

interface NodeInput {
  key: CourseDesignNodeKey; kind: CourseDesignNodeDto["kind"]; id: number; title: string; order: number;
  weekNumber: number | null; linkedMaterialCount: number; availableFrom: Date | null; availableUntil: Date | null;
  defaultMinutes: number; estimates: Map<CourseDesignNodeKey, number>;
  currentEstimates: Map<CourseDesignNodeKey, number>;
  changes: Map<CourseDesignNodeKey, CourseDesignPlan["scheduleChanges"][number]>; planned: boolean;
}

function node(input: NodeInput): CourseDesignNodeDto {
  const change = input.planned ? input.changes.get(input.key) : undefined;
  const current = { availableFrom: iso(input.availableFrom), availableUntil: iso(input.availableUntil) };
  const plannedSchedule = {
    availableFrom: change?.availableFrom !== undefined ? change.availableFrom : current.availableFrom,
    availableUntil: change?.availableUntil !== undefined ? change.availableUntil : current.availableUntil,
  };
  const manual = input.estimates.get(input.key);
  const currentManual = input.currentEstimates.get(input.key);
  return {
    key: input.key, kind: input.kind, id: input.id, title: input.title, order: input.order,
    weekNumber: input.weekNumber, linkedMaterialCount: input.linkedMaterialCount,
    current, planned: plannedSchedule,
    currentEstimatedMinutes: currentManual ?? input.defaultMinutes,
    plannedEstimatedMinutes: manual ?? input.defaultMinutes,
    estimateSource: manual !== undefined ? "manual" : input.kind === "quiz" ? "duration" : "default",
    changed: current.availableFrom !== plannedSchedule.availableFrom || current.availableUntil !== plannedSchedule.availableUntil,
  };
}

function buildEdges(content: CoursePreviewContent, plan: CourseDesignPlan, planned: boolean): CourseDesignEdgeDto[] {
  const edges: CourseDesignEdgeDto[] = [];
  for (const week of content.syllabus) {
    for (const id of week.materialIds) edges.push({ from: `syllabus:${week.id}`, to: `material:${id}`, type: "contains", minimumScorePercent: null, planned: false });
  }
  for (let index = 1; index < content.syllabus.length; index += 1) {
    edges.push({ from: `syllabus:${content.syllabus[index - 1].id}`, to: `syllabus:${content.syllabus[index].id}`, type: "sequence", minimumScorePercent: null, planned: false });
  }
  for (const prerequisite of plan.prerequisites) edges.push({ ...prerequisite, type: "prerequisite", planned });
  return edges;
}

function buildDiagnostics(content: CoursePreviewContent, nodes: CourseDesignNodeDto[], edges: CourseDesignEdgeDto[], nodeKeys: Set<CourseDesignNodeKey>): CourseDesignDiagnosticDto[] {
  const diagnostics: CourseDesignDiagnosticDto[] = [];
  const linkedMaterials = new Set(content.syllabus.flatMap((week) => week.materialIds));
  for (const material of content.materials) if (!linkedMaterials.has(material.id)) diagnostics.push({ code: "orphan_material", severity: "warning", nodeKeys: [`material:${material.id}`], value: null });
  for (const week of content.syllabus) if (week.materialIds.length === 0) diagnostics.push({ code: "empty_week", severity: "info", nodeKeys: [`syllabus:${week.id}`], value: week.weekNumber });
  for (const edge of edges.filter((entry) => entry.type === "prerequisite")) {
    const missing = [edge.from, edge.to].filter((key) => !nodeKeys.has(key));
    if (missing.length) diagnostics.push({ code: "missing_node", severity: "critical", nodeKeys: missing, value: null });
  }
  for (const node of nodes) {
    const from = node.planned.availableFrom ? Date.parse(node.planned.availableFrom) : null;
    const until = node.planned.availableUntil ? Date.parse(node.planned.availableUntil) : null;
    if (from !== null && until !== null && from >= until) diagnostics.push({ code: "invalid_window", severity: "critical", nodeKeys: [node.key], value: null });
  }
  const cycle = findCycle(edges.filter((edge) => edge.type === "prerequisite" && nodeKeys.has(edge.from) && nodeKeys.has(edge.to)));
  if (cycle.length) diagnostics.push({ code: "cycle", severity: "critical", nodeKeys: cycle, value: null });
  const dated = nodes.filter((node) => node.planned.availableUntil).sort((a, b) => Date.parse(a.planned.availableUntil!) - Date.parse(b.planned.availableUntil!));
  for (let start = 0; start < dated.length; start += 1) {
    const cluster = dated.filter((node) => {
      const diff = Date.parse(node.planned.availableUntil!) - Date.parse(dated[start].planned.availableUntil!);
      return diff >= 0 && diff <= 48 * 3_600_000;
    });
    if (cluster.length >= 3) { diagnostics.push({ code: "deadline_cluster", severity: "warning", nodeKeys: cluster.map((node) => node.key), value: cluster.length }); break; }
  }
  for (const bucket of buildWorkload(nodes, true)) if (bucket.overloaded) diagnostics.push({ code: "weekly_overload", severity: "warning", nodeKeys: bucket.items.map((item) => item.nodeKey), value: bucket.totalMinutes });
  return diagnostics;
}

function findCycle(edges: CourseDesignEdgeDto[]): CourseDesignNodeKey[] {
  const graph = new Map<CourseDesignNodeKey, CourseDesignNodeKey[]>();
  for (const edge of edges) graph.set(edge.from, [...(graph.get(edge.from) ?? []), edge.to]);
  const visiting = new Set<CourseDesignNodeKey>();
  const visited = new Set<CourseDesignNodeKey>();
  const stack: CourseDesignNodeKey[] = [];
  const visit = (key: CourseDesignNodeKey): CourseDesignNodeKey[] => {
    if (visiting.has(key)) return stack.slice(stack.indexOf(key)).concat(key);
    if (visited.has(key)) return [];
    visiting.add(key); stack.push(key);
    for (const next of graph.get(key) ?? []) { const found = visit(next); if (found.length) return found; }
    stack.pop(); visiting.delete(key); visited.add(key); return [];
  };
  for (const key of graph.keys()) { const found = visit(key); if (found.length) return found; }
  return [];
}

function buildWorkload(nodes: CourseDesignNodeDto[], planned: boolean): CourseDesignWorkloadBucketDto[] {
  const buckets = new Map<string, CourseDesignWorkloadBucketDto>();
  for (const node of nodes.filter((entry) => entry.kind !== "syllabus")) {
    const schedule = planned ? node.planned : node.current;
    const deadline = schedule.availableUntil ?? schedule.availableFrom;
    const bounds = deadline ? weekBounds(new Date(deadline)) : null;
    const key = bounds?.key ?? "unscheduled";
    const bucket = buckets.get(key) ?? { key, startsAt: bounds?.startsAt ?? null, endsAt: bounds?.endsAt ?? null, totalMinutes: 0, itemCount: 0, overloaded: false, items: [] };
    const minutes = planned ? node.plannedEstimatedMinutes : node.currentEstimatedMinutes;
    bucket.totalMinutes += minutes; bucket.itemCount += 1;
    bucket.items.push({ nodeKey: node.key, title: node.title, kind: node.kind, minutes, deadline });
    bucket.overloaded = bucket.totalMinutes > COURSE_WORKLOAD_OVERLOAD_MINUTES;
    buckets.set(key, bucket);
  }
  return [...buckets.values()].sort((a, b) => a.key === "unscheduled" ? 1 : b.key === "unscheduled" ? -1 : a.key.localeCompare(b.key));
}

function weekBounds(date: Date): { key: string; startsAt: string; endsAt: string } {
  const day = date.getUTCDay() || 7;
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day + 1));
  const end = new Date(start.getTime() + 6 * 86_400_000 + 86_399_999);
  return { key: start.toISOString().slice(0, 10), startsAt: start.toISOString(), endsAt: end.toISOString() };
}

function buildChanges(current: CourseDesignNodeDto[], planned: CourseDesignNodeDto[]): CourseDesignChangeDto[] {
  const byKey = new Map(current.map((node) => [node.key, node]));
  return planned.flatMap((node) => {
    const before = byKey.get(node.key);
    if (!before) return [];
    const fields: CourseDesignChangeDto["fields"] = [];
    if (before.current.availableFrom !== node.planned.availableFrom) fields.push("availableFrom");
    if (before.current.availableUntil !== node.planned.availableUntil) fields.push("availableUntil");
    if (before.currentEstimatedMinutes !== node.plannedEstimatedMinutes) fields.push("estimatedMinutes");
    return fields.length ? [{ nodeKey: node.key, title: node.title, kind: node.kind, fields }] : [];
  });
}

function iso(value: Date | null): string | null { return value?.toISOString() ?? null; }

export function normalizePlan(plan: CourseDesignPlan, nodeKeys: Set<CourseDesignNodeKey>): CourseDesignPlan | null {
  const prerequisites = plan.prerequisites.filter((entry) => nodeKeys.has(entry.from) && nodeKeys.has(entry.to) && entry.from !== entry.to);
  const estimates = dedupeEstimates(plan.estimates.filter((entry) => nodeKeys.has(entry.nodeKey)));
  const scheduleChanges = plan.scheduleChanges.filter((entry) => nodeKeys.has(entry.nodeKey));
  if (prerequisites.length !== plan.prerequisites.length || estimates.length > 500 || scheduleChanges.length > 500) return null;
  return { prerequisites, estimates, scheduleChanges };
}

function dedupeEstimates(entries: CourseDesignEstimate[]): CourseDesignEstimate[] {
  return [...new Map(entries.map((entry) => [entry.nodeKey, entry])).values()];
}
