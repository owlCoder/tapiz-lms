import { z } from "zod";

export const courseDesignNodeKindSchema = z.enum(["syllabus", "material", "quiz", "activity"]);
export const courseDesignNodeKeySchema = z.string().regex(/^(syllabus|material|quiz|activity):[1-9]\d*$/);
export const courseDesignScheduleSchema = z.object({ availableFrom: z.string().nullable(), availableUntil: z.string().nullable() });
export const courseDesignPrerequisiteSchema = z.object({
  from: courseDesignNodeKeySchema,
  to: courseDesignNodeKeySchema,
  minimumScorePercent: z.int().min(0).max(100).nullable(),
});
export const courseDesignEstimateSchema = z.object({ nodeKey: courseDesignNodeKeySchema, minutes: z.int().min(0).max(10_080) });
export const courseDesignScheduleChangeSchema = z.object({
  nodeKey: courseDesignNodeKeySchema,
  availableFrom: z.string().datetime({ offset: true }).nullable().optional(),
  availableUntil: z.string().datetime({ offset: true }).nullable().optional(),
});
export const courseDesignPlanSchema = z.object({
  prerequisites: z.array(courseDesignPrerequisiteSchema).max(500),
  estimates: z.array(courseDesignEstimateSchema).max(500),
  scheduleChanges: z.array(courseDesignScheduleChangeSchema).max(500),
});

const workloadItemSchema = z.object({ nodeKey: courseDesignNodeKeySchema, title: z.string(), kind: courseDesignNodeKindSchema, minutes: z.int(), deadline: z.string().nullable() });
const workloadBucketSchema = z.object({
  key: z.string(), startsAt: z.string().nullable(), endsAt: z.string().nullable(), totalMinutes: z.int(), itemCount: z.int(), overloaded: z.boolean(), items: z.array(workloadItemSchema),
});

export const courseDesignWorkspaceSchema = z.object({
  subject: z.object({ id: z.int(), name: z.string(), code: z.string(), academicYear: z.string() }),
  version: z.int(), hasDraft: z.boolean(), draftUpdatedAt: z.string().nullable(),
  nodes: z.array(z.object({
    key: courseDesignNodeKeySchema, kind: courseDesignNodeKindSchema, id: z.int(), title: z.string(), order: z.int(), weekNumber: z.int().nullable(), linkedMaterialCount: z.int(),
    current: courseDesignScheduleSchema, planned: courseDesignScheduleSchema,
    currentEstimatedMinutes: z.int(), plannedEstimatedMinutes: z.int(), estimateSource: z.enum(["manual", "duration", "default"]), changed: z.boolean(),
  })),
  edges: z.array(z.object({ from: courseDesignNodeKeySchema, to: courseDesignNodeKeySchema, type: z.enum(["contains", "sequence", "prerequisite"]), minimumScorePercent: z.int().nullable(), planned: z.boolean() })),
  diagnostics: z.array(z.object({
    code: z.enum(["cycle", "orphan_material", "empty_week", "missing_node", "invalid_window", "deadline_cluster", "weekly_overload"]),
    severity: z.enum(["info", "warning", "critical"]), nodeKeys: z.array(courseDesignNodeKeySchema), value: z.int().nullable(),
  })),
  workload: z.object({ overloadThresholdMinutes: z.int(), current: z.array(workloadBucketSchema), planned: z.array(workloadBucketSchema) }),
  changes: z.array(z.object({ nodeKey: courseDesignNodeKeySchema, title: z.string(), kind: courseDesignNodeKindSchema, fields: z.array(z.enum(["availableFrom", "availableUntil", "estimatedMinutes"])) })),
  plan: courseDesignPlanSchema,
});
