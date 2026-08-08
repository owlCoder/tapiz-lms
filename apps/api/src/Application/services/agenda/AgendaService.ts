import type { AgendaDto, AgendaItemDto } from "../../../Domain/dto/agenda/AgendaDto";
import type { IAgendaRepository } from "../../../Domain/repositories/agenda/IAgendaRepository";
import type { IAgendaService } from "../../../Domain/services/agenda/IAgendaService";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 31;

function atLocalTime(date: Date, value: string): Date {
  const [hours, minutes, seconds = "0"] = value.split(":");
  const result = new Date(date);
  result.setHours(Number(hours), Number(minutes), Number(seconds), 0);
  return result;
}

function isoWeekIsOdd(date: Date): boolean {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return week % 2 === 1;
}

/** Cross-subject agenda orchestrator. Database reads are category-wide, never per subject/item. */
export class AgendaService implements IAgendaService {
  constructor(private readonly repo: IAgendaRepository) {}

  async getMyAgenda(studentId: number, range: { start?: Date; end?: Date }): Promise<Result<AgendaDto>> {
    const start = range.start ?? new Date();
    start.setMilliseconds(0);
    const end = range.end ?? new Date(start.getTime() + 7 * DAY_MS);
    if (end <= start || end.getTime() - start.getTime() > MAX_RANGE_DAYS * DAY_MS) {
      return ErrCode(MessageCode.INVALID_REQUEST);
    }

    const [items, timetable] = await Promise.all([
      this.repo.findStudentItems(studentId, start, end),
      this.repo.findStudentTimetable(studentId),
    ]);
    const timetableItems: AgendaItemDto[] = [];
    for (let cursor = new Date(start); cursor < end; cursor = new Date(cursor.getTime() + DAY_MS)) {
      const dayOfWeek = ((cursor.getDay() + 6) % 7) + 1;
      for (const entry of timetable) {
        if (entry.dayOfWeek !== dayOfWeek) continue;
        if (entry.parityWeek === "odd" && !isoWeekIsOdd(cursor)) continue;
        if (entry.parityWeek === "even" && isoWeekIsOdd(cursor)) continue;
        const startsAt = atLocalTime(cursor, entry.startTime);
        const endsAt = atLocalTime(cursor, entry.endTime);
        if (startsAt < start || startsAt >= end) continue;
        timetableItems.push({
          id: `timetable:${entry.id}:${startsAt.toISOString().slice(0, 10)}`,
          kind: entry.sessionType === "lecture" ? "lecture" : "timetable",
          title: entry.sessionType === "lecture" ? entry.subjectName : `${entry.subjectName} · ${entry.sessionType}`,
          subjectId: entry.subjectId,
          subjectName: entry.subjectName,
          startsAt,
          endsAt,
          status: "upcoming",
          location: entry.groupLabel || null,
          target: { type: "timetable", entityId: entry.id, subjectId: entry.subjectId },
        });
      }
    }
    return Ok({ start, end, items: [...items, ...timetableItems].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()) });
  }
}
