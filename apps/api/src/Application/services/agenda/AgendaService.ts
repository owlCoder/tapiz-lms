import type { AgendaDto } from "../../../Domain/dto/agenda/AgendaDto";
import type { IAgendaRepository } from "../../../Domain/repositories/agenda/IAgendaRepository";
import type { IAgendaService } from "../../../Domain/services/agenda/IAgendaService";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 31;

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

    const items = await this.repo.findStudentItems(studentId, start, end);
    return Ok({ start, end, items: items.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()) });
  }
}
