import { z } from "zod";

export const ScoresheetBodySchema = z.object({
  name:          z.string().max(200),
  title:         z.string().max(200).optional(),
  academicYear:  z.string().max(20).optional(),
  exportColumns: z.array(z.union([z.string().max(100), z.number()])).max(100).optional(),
  /** Plain black-and-white layout with a signature line, for physical archive/signing — no color coding or statistics pages. */
  printFriendly: z.boolean().optional(),
  columns: z.array(z.object({
    id:        z.union([z.string().max(100), z.number()]),
    name:      z.string().max(200),
    type:      z.string().max(50).optional(),
    isHidden:  z.boolean().optional(),
    maxPoints: z.number().nullable().optional(),
    passThreshold: z.number().nullable().optional(),
    formula:   z.string().max(500).optional(),
  })).max(100),
  rows: z.array(z.object({
    studentName:   z.string().max(200).optional(),
    indexNumber:   z.string().max(50).optional(),
    computedCells: z.record(z.string().max(100), z.unknown()).optional(),
  })).max(2000),
});

export type ScoresheetBody = z.infer<typeof ScoresheetBodySchema>;
