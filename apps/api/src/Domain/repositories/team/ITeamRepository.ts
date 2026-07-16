import type { Result } from "../../../shared/result";
import type { TeamDto } from "../../dto/team/TeamDto";

export interface ITeamRepository {
  listBySubject(subjectId: number): Promise<Result<TeamDto[]>>;
  getById(teamId: number): Promise<Result<TeamDto>>;
  create(subjectId: number, name: string): Promise<Result<TeamDto>>;
  rename(teamId: number, name: string): Promise<Result<TeamDto>>;
  delete(teamId: number): Promise<Result<void>>;
  /** Returns `false` when the student is already in a team for this subject (unique violation). */
  addMember(teamId: number, subjectId: number, studentId: number): Promise<Result<boolean>>;
  /** Returns `false` when the student was not a member. */
  removeMember(teamId: number, studentId: number): Promise<Result<boolean>>;
  /** Enrolled students of the subject who are not in any team yet. */
  listUnassignedStudentIds(subjectId: number): Promise<Result<number[]>>;
  /** Creates several teams and their members in bulk (used by randomize). */
  createTeamsBulk(subjectId: number, teams: { name: string; studentIds: number[] }[]): Promise<Result<void>>;
  /** The team the student belongs to for this subject, or `null`. */
  findTeamForStudent(subjectId: number, studentId: number): Promise<Result<TeamDto | null>>;
}
