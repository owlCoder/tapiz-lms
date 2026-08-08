import type { AgendaDto } from "../../dto/agenda/AgendaDto";
import type { Result } from "../../../shared/result";

export interface IAgendaService {
  getMyAgenda(studentId: number, range: { start?: Date; end?: Date }): Promise<Result<AgendaDto>>;
}
