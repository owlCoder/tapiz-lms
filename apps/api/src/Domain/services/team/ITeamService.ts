import type { Result } from "../../../shared/result";
import type { RandomizeTeamsDto, TeamDto } from "../../dto/team/TeamDto";

export interface ITeamService {
  list(assistantId: number, subjectId: number): Promise<Result<TeamDto[]>>;
  create(assistantId: number, subjectId: number, name: string, scoreColumnId?: number | null): Promise<Result<TeamDto>>;
  update(assistantId: number, teamId: number, data: { name?: string; scoreColumnId?: number | null }): Promise<Result<TeamDto>>;
  delete(assistantId: number, teamId: number): Promise<Result<void>>;
  addMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>>;
  addMembersBulk(assistantId: number, teamId: number, studentIds: number[]): Promise<Result<{ team: TeamDto; added: number[]; duplicates: number[] }>>;
  removeMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>>;
  /** Randomly distributes unassigned enrolled students into new teams; returns the full team list. */
  randomize(assistantId: number, subjectId: number, dto: RandomizeTeamsDto): Promise<Result<TeamDto[]>>;
  myTeam(studentId: number, subjectId: number): Promise<Result<TeamDto | null>>;
}
