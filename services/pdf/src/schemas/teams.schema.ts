import { z } from "zod";

export const TeamsPdfBodySchema = z.object({
  subjectName: z.string().min(1).max(200),
  academicYear: z.string().min(1).max(50),
  teamsCount: z.number().int().min(0).max(500),
  teams: z.array(z.object({
    team: z.string().min(1).max(200),
    indices: z.array(z.string().min(1).max(100)).min(1).max(50),
    fullNames: z.array(z.string().min(1).max(200)).min(1).max(50),
    github: z.string().min(1).max(500),
  }).refine((team) => team.indices.length === team.fullNames.length, {
    message: "Broj indeksa i imena mora biti isti",
    path: ["fullNames"],
  })).max(5000),
});

export type TeamsPdfBody = z.infer<typeof TeamsPdfBodySchema>;
