import { and, asc, eq, inArray, notExists, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  projectTeamMembers,
  projectTeams,
  students,
  studentSubjects,
  type ProjectTeamRow,
} from "../../db/schema";
import type { ITeamRepository } from "../../../Domain/repositories/team/ITeamRepository";
import type { TeamDto, TeamMemberDto } from "../../../Domain/dto/team/TeamDto";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

export class TeamRepository implements ITeamRepository {
  constructor(private readonly db: Db) {}

  private mapTeam(row: ProjectTeamRow, members: TeamMemberDto[]): TeamDto {
    return {
      id: row.id,
      subjectId: row.subject_id,
      name: row.name,
      scoreColumnId: row.scoreColumnId,
      createdAt: row.createdAt,
      members,
    };
  }

  private async loadMembers(teamIds: number[]): Promise<Map<number, TeamMemberDto[]>> {
    const byTeam = new Map<number, TeamMemberDto[]>();
    if (teamIds.length === 0) return byTeam;
    const rows = await this.db
      .select({
        teamId: projectTeamMembers.team_id,
        studentId: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        indexNumber: students.indexNumber,
        enrollmentYear: students.enrollmentYear,
        smer: students.smer,
        joinedAt: projectTeamMembers.joinedAt,
      })
      .from(projectTeamMembers)
      .innerJoin(students, eq(projectTeamMembers.student_id, students.id))
      .where(inArray(projectTeamMembers.team_id, teamIds))
      .orderBy(asc(students.lastName), asc(students.firstName));
    for (const { teamId, ...member } of rows) {
      const list = byTeam.get(teamId) ?? [];
      list.push(member);
      byTeam.set(teamId, list);
    }
    return byTeam;
  }

  async listBySubject(subjectId: number): Promise<Result<TeamDto[]>> {
    try {
      const teams = await this.db.select().from(projectTeams)
        .where(eq(projectTeams.subject_id, subjectId))
        .orderBy(asc(projectTeams.name), asc(projectTeams.id));
      const members = await this.loadMembers(teams.map((t) => t.id));
      return Ok(teams.map((t) => this.mapTeam(t, members.get(t.id) ?? [])));
    } catch {
      return Err("Greška pri učitavanju timova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getById(teamId: number): Promise<Result<TeamDto>> {
    try {
      const [team] = await this.db.select().from(projectTeams).where(eq(projectTeams.id, teamId));
      if (!team) return ErrCode(MessageCode.TEAM_NOT_FOUND);
      const members = await this.loadMembers([team.id]);
      return Ok(this.mapTeam(team, members.get(team.id) ?? []));
    } catch {
      return Err("Greška pri učitavanju tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(subjectId: number, name: string, scoreColumnId?: number | null): Promise<Result<TeamDto>> {
    try {
      const [row] = await this.db.insert(projectTeams)
        .values({ subject_id: subjectId, name, scoreColumnId: scoreColumnId ?? null })
        .returning();
      return Ok(this.mapTeam(row, []));
    } catch {
      return Err("Greška pri kreiranju tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(teamId: number, data: { name?: string; scoreColumnId?: number | null }): Promise<Result<TeamDto>> {
    try {
      const values: Partial<typeof projectTeams.$inferInsert> = {};
      if (data.name !== undefined) values.name = data.name;
      if (data.scoreColumnId !== undefined) values.scoreColumnId = data.scoreColumnId;
      const [row] = await this.db.update(projectTeams).set(values).where(eq(projectTeams.id, teamId)).returning();
      if (!row) return ErrCode(MessageCode.TEAM_NOT_FOUND);
      return this.getById(row.id);
    } catch {
      return Err("Greška pri izmeni tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(teamId: number): Promise<Result<void>> {
    try {
      await this.db.delete(projectTeams).where(eq(projectTeams.id, teamId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addMember(teamId: number, subjectId: number, studentId: number): Promise<Result<boolean>> {
    try {
      await this.db.insert(projectTeamMembers)
        .values({ team_id: teamId, subject_id: subjectId, student_id: studentId });
      return Ok(true);
    } catch (e) {
      if (isUniqueViolation(e)) return Ok(false);
      return Err("Greška pri dodavanju člana tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addMembersBulk(teamId: number, subjectId: number, studentIds: number[]): Promise<Result<{ added: number[]; duplicates: number[] }>> {
    try {
      // Three round trips total (enrollment SELECT, dedup SELECT, one multi-row INSERT) instead
      // of a loop of single add-member calls — keeps this serverless-friendly under the Aiven
      // connection limit regardless of how many students are selected. Sequential, not
      // Promise.all: the pool holds a single connection (max: 1), so concurrent queries would
      // just queue behind each other anyway.
      const enrolledRows = await this.db
        .select({ studentId: studentSubjects.student_id })
        .from(studentSubjects)
        .where(and(eq(studentSubjects.subject_id, subjectId), inArray(studentSubjects.student_id, studentIds)));
      const existingRows = await this.db
        .select({ studentId: projectTeamMembers.student_id })
        .from(projectTeamMembers)
        .where(and(eq(projectTeamMembers.subject_id, subjectId), inArray(projectTeamMembers.student_id, studentIds)));
      const enrolled = new Set(enrolledRows.map((r) => r.studentId));
      const alreadyInTeam = new Set(existingRows.map((r) => r.studentId));
      const duplicates = studentIds.filter((id) => !enrolled.has(id) || alreadyInTeam.has(id));
      const toInsert = studentIds.filter((id) => enrolled.has(id) && !alreadyInTeam.has(id));
      if (toInsert.length > 0) {
        await this.db.insert(projectTeamMembers).values(
          toInsert.map((studentId) => ({ team_id: teamId, subject_id: subjectId, student_id: studentId })),
        );
      }
      return Ok({ added: toInsert, duplicates });
    } catch {
      return Err("Greška pri dodavanju članova tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeMember(teamId: number, studentId: number): Promise<Result<boolean>> {
    try {
      const deleted = await this.db.delete(projectTeamMembers)
        .where(and(eq(projectTeamMembers.team_id, teamId), eq(projectTeamMembers.student_id, studentId)))
        .returning({ id: projectTeamMembers.id });
      return Ok(deleted.length > 0);
    } catch {
      return Err("Greška pri uklanjanju člana tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listUnassignedStudentIds(subjectId: number): Promise<Result<number[]>> {
    try {
      const rows = await this.db
        .select({ studentId: studentSubjects.student_id })
        .from(studentSubjects)
        .where(and(
          eq(studentSubjects.subject_id, subjectId),
          notExists(
            this.db.select({ one: sql`1` }).from(projectTeamMembers).where(and(
              eq(projectTeamMembers.subject_id, subjectId),
              eq(projectTeamMembers.student_id, studentSubjects.student_id),
            )),
          ),
        ));
      return Ok(rows.map((r) => r.studentId));
    } catch {
      return Err("Greška pri učitavanju neraspoređenih studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createTeamsBulk(subjectId: number, teams: { name: string; studentIds: number[] }[]): Promise<Result<void>> {
    try {
      if (teams.length === 0) return Ok(undefined);
      // Two bulk INSERTs (teams, then members) instead of a multi-round-trip transaction —
      // serverless-friendly; a failure between them leaves empty teams, not corrupt data.
      const createdTeams = await this.db.insert(projectTeams)
        .values(teams.map((t) => ({ subject_id: subjectId, name: t.name })))
        .returning();
      const memberValues = createdTeams.flatMap((row, i) =>
        teams[i].studentIds.map((studentId) => ({
          team_id: row.id,
          subject_id: subjectId,
          student_id: studentId,
        })),
      );
      if (memberValues.length > 0) {
        await this.db.insert(projectTeamMembers).values(memberValues);
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri raspodeli studenata u timove", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findTeamForStudent(subjectId: number, studentId: number): Promise<Result<TeamDto | null>> {
    try {
      const [membership] = await this.db
        .select({ teamId: projectTeamMembers.team_id })
        .from(projectTeamMembers)
        .where(and(
          eq(projectTeamMembers.subject_id, subjectId),
          eq(projectTeamMembers.student_id, studentId),
        ));
      if (!membership) return Ok(null);
      const team = await this.getById(membership.teamId);
      if (!team.ok) return team;
      return Ok(team.value);
    } catch {
      return Err("Greška pri učitavanju tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
