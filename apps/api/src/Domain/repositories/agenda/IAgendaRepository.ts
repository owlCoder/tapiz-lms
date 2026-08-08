import type { AgendaItemDto } from "../../dto/agenda/AgendaDto";

export interface AgendaTimetableEntry {
  id: number;
  subjectId: number;
  subjectName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: string;
  groupLabel: string;
  parityWeek: string;
}

export interface IAgendaRepository {
  findStudentItems(studentId: number, start: Date, end: Date): Promise<AgendaItemDto[]>;
  findStudentTimetable(studentId: number): Promise<AgendaTimetableEntry[]>;
}
