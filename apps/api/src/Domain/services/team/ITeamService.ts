import type { Result } from "../../../shared/result";
import type { RandomizeTeamsDto, TeamDto } from "../../dto/team/TeamDto";

export interface ITeamService {
  list(assistantId: number, subjectId: number): Promise<Result<TeamDto[]>>;
  create(assistantId: number, subjectId: number, name: string): Promise<Result<TeamDto>>;
  rename(assistantId: number, teamId: number, name: string): Promise<Result<TeamDto>>;
  delete(assistantId: number, teamId: number): Promise<Result<void>>;
  addMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>>;
  removeMember(assistantId: number, teamId: number, studentId: number): Promise<Result<TeamDto>>;
  /** Randomly distributes unassigned enrolled students into new teams; returns the full team list. */
  randomize(assistantId: number, subjectId: number, dto: RandomizeTeamsDto): Promise<Result<TeamDto[]>>;
  myTeam(studentId: number, subjectId: number): Promise<Result<TeamDto | null>>;
}
