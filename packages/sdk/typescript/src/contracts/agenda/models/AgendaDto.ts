export type AgendaItemKind = "lecture" | "timetable" | "quiz" | "practical" | "form" | "exam" | "office_hours";
export type AgendaItemStatus = "upcoming" | "open" | "closed" | "completed" | "registered" | "submitted" | "responded";

/** Safe entity reference returned by the API. Consumers must map it to their own known routes. */
export interface AgendaTargetDto { type: AgendaItemKind; entityId: number; subjectId: number | null; }
export interface AgendaItemDto {
  id: string; kind: AgendaItemKind; title: string; subjectId: number | null; subjectName: string | null;
  startsAt: string; endsAt: string | null; status: AgendaItemStatus; location: string | null; target: AgendaTargetDto;
}
export interface AgendaDto { start: string; end: string; items: AgendaItemDto[]; }
export interface AgendaRange { start?: string; end?: string; }
