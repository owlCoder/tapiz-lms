import type { AgendaItemDto } from "../../dto/agenda/AgendaDto";

export interface IAgendaRepository {
  findStudentItems(studentId: number, start: Date, end: Date): Promise<AgendaItemDto[]>;
}
