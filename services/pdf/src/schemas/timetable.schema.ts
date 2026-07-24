import { z } from "zod";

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

export const TimetableBodySchema = z.object({
  studyProgramLabel: z.string().max(200),
  semester:           z.number().int(),
  academicYear:       z.string().max(9),
  rows: z.array(TimetableRowSchema).max(1000),
});

export type TimetableBody = z.infer<typeof TimetableBodySchema>;
export type TimetableRow  = z.infer<typeof TimetableRowSchema>;
