import type { ReleaseCalendarEntry } from "../../../Domain/models/ReleaseCalendar";
import type { IReleaseCalendarRepository } from "../../../Domain/repositories/releaseCalendar/IReleaseCalendarRepository";
import type { IReleaseCalendarService, ReleaseCalendarActor, ReleaseCalendarQuery, ScheduleReleaseInput } from "../../../Domain/services/releaseCalendar/IReleaseCalendarService";
import { ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

// The academic calendar asks for a whole academic year including the next September exam term
// (1 August to 1 October of the following year, up to 427 days).
const MAX_RELEASE_RANGE_DAYS = 450;

function validRange(query: ReleaseCalendarQuery): boolean {
  const length = query.endsAt.getTime() - query.startsAt.getTime();
  return Number.isFinite(query.startsAt.getTime()) && Number.isFinite(query.endsAt.getTime()) && length > 0 && length <= MAX_RELEASE_RANGE_DAYS * 24 * 60 * 60 * 1000;
}

export class ReleaseCalendarService implements IReleaseCalendarService {
  constructor(private readonly repo: IReleaseCalendarRepository) {}

  list(actor: ReleaseCalendarActor, query: ReleaseCalendarQuery): Promise<Result<ReleaseCalendarEntry[]>> {
    if (!validRange(query)) return Promise.resolve(ErrCode(MessageCode.INVALID_REQUEST));
    return this.repo.list(actor, actor, query);
  }

  listContent(actor: ReleaseCalendarActor, subjectId: number) {
    if (!Number.isInteger(subjectId) || subjectId <= 0) return Promise.resolve(ErrCode(MessageCode.INVALID_REQUEST));
    return this.repo.listContent(actor, actor, subjectId);
  }

  async schedule(actor: ReleaseCalendarActor, input: ScheduleReleaseInput): Promise<Result<ReleaseCalendarEntry>> {
    if (!Number.isFinite(input.releaseAt.getTime()) || input.title.trim().length === 0) return ErrCode(MessageCode.INVALID_REQUEST);
    const access = await this.repo.canManageContent(actor, actor, input);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.ACCESS_DENIED);
    return this.repo.upsert(actor, { ...input, actorId: actor.id });
  }

  async unschedule(actor: ReleaseCalendarActor, id: number): Promise<Result<boolean>> {
    const existing = await this.repo.findById(actor, id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    const access = await this.repo.canManageContent(actor, actor, existing.value);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.ACCESS_DENIED);
    return this.repo.delete(actor, id);
  }
}
