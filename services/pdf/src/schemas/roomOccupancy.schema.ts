import { z } from "zod";
import { TIMETABLE_LOCALES, DEFAULT_TIMETABLE_LOCALE } from "../generators/timetableLabels";

export const OccupancySessionSchema = z.object({
  dayOfWeek:   z.number().int().min(1).max(7),
  startTime:   z.string().max(20),
  endTime:     z.string().max(20),
  groupLabel:  z.string().max(100),
  sessionType: z.string().max(30),
  subjectName: z.string().max(200),
  /** School hours this session occupies — drives the weekly total, since blocks vary in length. */
  schoolHours: z.number().min(0).max(12),
});

export const OccupancyRoomSchema = z.object({
  name:     z.string().max(200),
  roomType: z.string().max(30),
  capacity: z.number().int().nullable().optional(),
  sessions: z.array(OccupancySessionSchema).max(200),
});

export const RoomOccupancyBodySchema = z.object({
  studyProgramLabel: z.string().max(200),
  academicYear:      z.string().max(9),
  locale:            z.enum(TIMETABLE_LOCALES).default(DEFAULT_TIMETABLE_LOCALE),
  semester:          z.number().int().optional(),
  /**
   * School hours a room could theoretically host in a week, used as the utilization denominator
   * (8 hours x 5 teaching days by the Pravilnik). Sent by the caller so the report stays correct
   * if a faculty teaches Saturdays.
   */
  weeklyCapacityHours: z.number().int().min(1).max(120).default(40),
  rooms: z.array(OccupancyRoomSchema).max(300),
});

export type RoomOccupancyBody = z.infer<typeof RoomOccupancyBodySchema>;
export type OccupancyRoom     = z.infer<typeof OccupancyRoomSchema>;
