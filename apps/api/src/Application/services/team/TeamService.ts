import type { ITeamRepository } from "../../../Domain/repositories/team/ITeamRepository";
import type { ITeamService } from "../../../Domain/services/team/ITeamService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { RandomizeTeamsDto, TeamDto } from "../../../Domain/dto/team/TeamDto";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

const DEFAULT_TEAM_SIZE = 3;

/** Unbiased in-place Fisher–Yates shuffle. */
function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** One past the highest number in use under this prefix, so deleted teams never make names repeat. */
function nextTeamNumber(names: string[], prefix: string): number {
  const start = `${prefix.toLowerCase()} `;
  const used = names
    .map((name) => name.trim().toLowerCase())
    .filter((name) => name.startsWith(start))
    .map((name) => Number(name.slice(start.length)))
    .filter(Number.isInteger);
  return Math.max(0, ...used) + 1;
}

import { assertColumnInSubject } from "../shared/assertColumnInSubject";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";

export class TeamService implements ITeamService {
  constructor(
    private readonly repo: ITeamRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly scoreColumnRepo: IScoreColumnRepository,
  ) {}

  private async assertAssistantAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return Ok(undefined);
  }

  async list(assistantId: number, subjectId: number): Promise<Result<TeamDto[]>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.repo.listBySubject(subjectId);
  }

  async create(assistantId: number, subjectId: number, name: string, scoreColumnId?: number | null): Promise<Result<TeamDto>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (scoreColumnId) {
      const column = await assertColumnInSubject(this.scoreColumnRepo, subjectId, scoreColumnId);
      if (!column.ok) return column;
    }
    return this.repo.create(subjectId, name, scoreColumnId);
  }

  async update(assistantId: number, teamId: number, data: { name?: string; scoreColumnId?: number | null }): Promise<Result<TeamDto>> {
    const team = await this.repo.getById(teamId);
    if (!team.ok) return team;
    const access = await this.assertAssistantAccess(assistantId, team.value.subjectId);
    if (!access.ok) return access;
    if (data.scoreColumnId && data.scoreColumnId !== team.value.scoreColumnId) {
      const column = await assertColumnInSubject(this.scoreColumnRepo, team.value.subjectId, data.scoreColumnId);
      if (!column.ok) return column;
    }
    return this.repo.update(teamId, data);
  }

  async delete(assistantId: number, teamId: number): Promise<Result<void>> {
    const team = await this.repo.getById(teamId);
    if (!team.ok) return team;
    const access = await this.assertAssistantAccess(assistantId, team.value.subjectId);
    if (!access.ok) return access;
    return this.repo.delete(teamId);
  }

  async addMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>> {
    const team = await this.repo.getById(teamId);
    if (!team.ok) return team;
    const access = await this.assertAssistantAccess(assistantId, team.value.subjectId);
    if (!access.ok) return access;

    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, team.value.subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);

    const added = await this.repo.addMember(teamId, team.value.subjectId, studentId);
    if (!added.ok) return added;
    if (!added.value) return ErrCode(MessageCode.STUDENT_ALREADY_IN_TEAM);
    return this.repo.getById(teamId);
  }

  async addMembersBulk(assistantId: number, teamId: number, studentIds: number[]): Promise<Result<{ team: TeamDto; added: number[]; duplicates: number[] }>> {
    const team = await this.repo.getById(teamId);
    if (!team.ok) return team;
    const access = await this.assertAssistantAccess(assistantId, team.value.subjectId);
    if (!access.ok) return access;

    const result = await this.repo.addMembersBulk(teamId, team.value.subjectId, studentIds);
    if (!result.ok) return result;

    const refreshed = await this.repo.getById(teamId);
    if (!refreshed.ok) return refreshed;
    return Ok({ team: refreshed.value, added: result.value.added, duplicates: result.value.duplicates });
  }

  async removeMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>> {
    const team = await this.repo.getById(teamId);
    if (!team.ok) return team;
    const access = await this.assertAssistantAccess(assistantId, team.value.subjectId);
    if (!access.ok) return access;

    const removed = await this.repo.removeMember(teamId, studentId);
    if (!removed.ok) return removed;
    if (!removed.value) return ErrCode(MessageCode.TEAM_MEMBER_NOT_FOUND);
    return this.repo.getById(teamId);
  }

  async randomize(assistantId: number, subjectId: number, dto: RandomizeTeamsDto): Promise<Result<TeamDto[]>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;

    const unassigned = await this.repo.listUnassignedStudentIds(subjectId);
    if (!unassigned.ok) return unassigned;
    if (unassigned.value.length === 0) return ErrCode(MessageCode.NO_STUDENTS_TO_ASSIGN);

    const pool = shuffle([...unassigned.value]);
    const teamCount = dto.teamCount != null && dto.teamCount > 0
      ? Math.min(dto.teamCount, pool.length)
      : Math.max(1, Math.ceil(pool.length / (dto.teamSize && dto.teamSize > 0 ? dto.teamSize : DEFAULT_TEAM_SIZE)));

    const existing = await this.repo.listBySubject(subjectId);
    if (!existing.ok) return existing;
    const prefix = dto.namePrefix?.trim() || "Tim";
    const startIndex = nextTeamNumber(existing.value.map((team) => team.name), prefix);

    // Round-robin keeps team sizes within 1 of each other.
    const buckets: number[][] = Array.from({ length: teamCount }, () => []);
    pool.forEach((studentId, i) => buckets[i % teamCount].push(studentId));

    const created = await this.repo.createTeamsBulk(
      subjectId,
      buckets.map((studentIds, i) => ({ name: `${prefix} ${startIndex + i}`, studentIds })),
    );
    if (!created.ok) return created;

    return this.repo.listBySubject(subjectId);
  }

  async myTeam(studentId: number, subjectId: number): Promise<Result<TeamDto | null>> {
    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.repo.findTeamForStudent(subjectId, studentId);
  }
}
