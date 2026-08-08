export const agendaItemKinds = ["lecture", "timetable", "quiz", "practical", "form", "exam", "office_hours"] as const;
export type AgendaItemKind = typeof agendaItemKinds[number];

/** A discriminated internal entity reference, deliberately never a user-provided URL. */
export interface AgendaTargetDto {
  type: AgendaItemKind;
  entityId: number;
  subjectId: number | null;
}

export interface AgendaItemDto {
  id: string;
  kind: AgendaItemKind;
  title: string;
  subjectId: number | null;
  subjectName: string | null;
  startsAt: Date;
  endsAt: Date | null;
  status: "upcoming" | "open" | "closed" | "completed" | "registered" | "submitted" | "responded";
  location: string | null;
  target: AgendaTargetDto;
}

export interface AgendaDto {
  start: Date;
  end: Date;
  items: AgendaItemDto[];
}
