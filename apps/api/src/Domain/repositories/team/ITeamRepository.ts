import type { Result } from "../../../shared/result";
import type { TeamDto } from "../../dto/team/TeamDto";

export interface ITeamRepository {
  listBySubject(subjectId: number): Promise<Result<TeamDto[]>>;
  getById(teamId: number): Promise<Result<TeamDto>>;
  create(subjectId: number, name: string, scoreColumnId?: number | null): Promise<Result<TeamDto>>;
  update(teamId: number, data: { name?: string; scoreColumnId?: number | null }): Promise<Result<TeamDto>>;
  delete(teamId: number): Promise<Result<void>>;
  /** Returns `false` when the student is already in a team for this subject (unique violation). */
  addMember(teamId: number, subjectId: number, studentId: number): Promise<Result<boolean>>;
  /**
   * Adds several students to a team. Only inserts students who are enrolled in the subject and
   * not already in a team for it; `duplicates` are the studentIds skipped for either reason.
   */
  addMembersBulk(teamId: number, subjectId: number, studentIds: number[]): Promise<Result<{ added: number[]; duplicates: number[] }>>;
  /** Returns `false` when the student was not a member. */
  removeMember(teamId: number, studentId: number): Promise<Result<boolean>>;
  /** Enrolled students of the subject who are not in any team yet. */
  listUnassignedStudentIds(subjectId: number): Promise<Result<number[]>>;
  /** Creates several teams and their members in bulk (used by randomize). */
  createTeamsBulk(subjectId: number, teams: { name: string; studentIds: number[] }[]): Promise<Result<void>>;
  /** The team the student belongs to for this subject, or `null`. */
  findTeamForStudent(subjectId: number, studentId: number): Promise<Result<TeamDto | null>>;
}
