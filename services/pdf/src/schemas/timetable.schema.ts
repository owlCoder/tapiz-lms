import { z } from "zod";
import { TIMETABLE_LOCALES, DEFAULT_TIMETABLE_LOCALE } from "../generators/timetableLabels";

export const TimetableRowSchema = z.object({
  dayOfWeek:       z.number().int().min(1).max(7),
  groupLabel:      z.string().max(100),
  startTime:       z.string().max(20),
  endTime:         z.string().max(20),
  roomName:        z.string().max(200),
  sessionType:     z.string().max(30),
  subjectName:     z.string().max(200),
  instructorNames: z.string().max(300),
});

/** One block of cover-page text. `style` drives layout only; the wording is the caller's. */
export const TimetableNoteSchema = z.object({
  text:  z.string().max(2000),
  style: z.enum(["heading", "paragraph", "bullet"]).default("paragraph"),
});

export const TimetableSectionSchema = z.object({
  semester: z.number().int(),
  rows:     z.array(TimetableRowSchema).max(1000),
});

export const TimetableBodySchema = z.object({
  studyProgramLabel: z.string().max(200),
  academicYear:       z.string().max(9),
  locale:             z.enum(TIMETABLE_LOCALES).default(DEFAULT_TIMETABLE_LOCALE),
  // Single-semester form (what `apps/api`'s per-version export sends).
  semester:           z.number().int().optional(),
  rows:               z.array(TimetableRowSchema).max(1000).optional(),
  // Multi-semester form: one section per semester, each starting on its own page.
  sections:           z.array(TimetableSectionSchema).max(12).optional(),
  // Optional cover page of standing notes; omit both to start straight on the first semester.
  notesTitle:         z.string().max(200).optional(),
  notes:              z.array(TimetableNoteSchema).max(60).optional(),
}).refine((b) => b.sections != null || b.rows != null, {
  message: "Potrebno je poslati `rows` ili `sections`",
  path: ["rows"],
});

export type TimetableBody = z.infer<typeof TimetableBodySchema>;
export type TimetableRow  = z.infer<typeof TimetableRowSchema>;
export type TimetableNote = z.infer<typeof TimetableNoteSchema>;
