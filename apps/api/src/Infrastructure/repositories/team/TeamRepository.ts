import { and, asc, eq, inArray, notExists, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  projectTeamMembers, projectTeams, students, studentSubjects, type ProjectTeamRow
} from "../../db/schema";
import type { ITeamRepository } from "../../../Domain/repositories/team/ITeamRepository";
import type { TeamDto, TeamMemberDto } from "../../../Domain/dto/team/TeamDto";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function isUniqueViolation(e: unknown): boolean {
  return isDuplicateKeyError(e);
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
      .orderBy(asc(students.lastName), asc(students.firstName), asc(students.id));
    for (const { teamId, ...member } of rows) {
      const list = byTeam.get(teamId) ?? [];
      list.push(member);
      byTeam.set(teamId, list);
    }
    return byTeam;
  }

  listBySubject(subjectId: number): Promise<Result<TeamDto[]>> {
    return repoTry("TeamRepository.listBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const teams = await this.db.select().from(projectTeams)
        .where(eq(projectTeams.subject_id, subjectId))
        .orderBy(asc(projectTeams.name), asc(projectTeams.id));
      const members = await this.loadMembers(teams.map((t) => t.id));
      return teams.map((t) => this.mapTeam(t, members.get(t.id) ?? []));
    });
  }

  getById(teamId: number): Promise<Result<TeamDto>> {
    return repoTry("TeamRepository.getById", MessageCode.INTERNAL_ERROR, async () => {
      const [team] = await this.db.select().from(projectTeams).where(eq(projectTeams.id, teamId));
      if (!team) return ErrCode(MessageCode.TEAM_NOT_FOUND);
      const members = await this.loadMembers([team.id]);
      return this.mapTeam(team, members.get(team.id) ?? []);
    });
  }

  create(subjectId: number, name: string, scoreColumnId?: number | null): Promise<Result<TeamDto>> {
    return repoTry("TeamRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, projectTeams, { subject_id: subjectId, name, scoreColumnId: scoreColumnId ?? null });
      return this.mapTeam(row, []);
    });
  }

  update(teamId: number, data: { name?: string; scoreColumnId?: number | null }): Promise<Result<TeamDto>> {
    return repoTry("TeamRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const values: Partial<typeof projectTeams.$inferInsert> = {};
      if (data.name !== undefined) values.name = data.name;
      if (data.scoreColumnId !== undefined) values.scoreColumnId = data.scoreColumnId;
      const [row] = await updateAndReturn(this.db, projectTeams, values, eq(projectTeams.id, teamId));
      if (!row) return ErrCode(MessageCode.TEAM_NOT_FOUND);
      return this.getById(row.id);
    });
  }

  delete(teamId: number): Promise<Result<void>> {
    return repoTry("TeamRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(projectTeams).where(eq(projectTeams.id, teamId));
      return;
    });
  }

  async addMember(teamId: number, subjectId: number, studentId: number): Promise<Result<boolean>> {
    try {
      await this.db.insert(projectTeamMembers)
        .values({ team_id: teamId, subject_id: subjectId, student_id: studentId });
      return Ok(true);
    } catch (e) {
      if (isUniqueViolation(e)) return Ok(false);
      getAppLogger().error("[TeamRepository.addMember]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  addMembersBulk(teamId: number, subjectId: number, studentIds: number[]): Promise<Result<{ added: number[]; duplicates: number[] }>> {
    return repoTry("TeamRepository.addMembersBulk", MessageCode.INTERNAL_ERROR, async () => {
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
      return { added: toInsert, duplicates };
    });
  }

  removeMember(teamId: number, studentId: number): Promise<Result<boolean>> {
    return repoTry("TeamRepository.removeMember", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await this.db.delete(projectTeamMembers)
        .where(and(eq(projectTeamMembers.team_id, teamId), eq(projectTeamMembers.student_id, studentId)));
      return ((deleted[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }

  listUnassignedStudentIds(subjectId: number): Promise<Result<number[]>> {
    return repoTry("TeamRepository.listUnassignedStudentIds", MessageCode.INTERNAL_ERROR, async () => {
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
      return rows.map((r) => r.studentId);
    });
  }

  createTeamsBulk(subjectId: number, teams: { name: string; studentIds: number[] }[]): Promise<Result<void>> {
    return repoTry("TeamRepository.createTeamsBulk", MessageCode.INTERNAL_ERROR, async () => {
      if (teams.length === 0) return;
      // Capture the actual MySQL-generated IDs per row; bulk insertId arithmetic is unsafe when
      // auto-increment gaps or triggers are present. Keep team/member persistence atomic.
      await this.db.transaction(async (tx) => {
        const createdIds: number[] = [];
        for (const team of teams) {
          const inserted = await tx.insert(projectTeams).values({ subject_id: subjectId, name: team.name }).$returningId();
          createdIds.push(inserted[0]!.id);
        }
        const memberValues = createdIds.flatMap((teamId, i) =>
          teams[i].studentIds.map((studentId) => ({
          team_id: teamId,
          subject_id: subjectId,
          student_id: studentId,
          })),
        );
        if (memberValues.length > 0) await tx.insert(projectTeamMembers).values(memberValues);
      });
      return;
    });
  }

  findTeamForStudent(subjectId: number, studentId: number): Promise<Result<TeamDto | null>> {
    return repoTry("TeamRepository.findTeamForStudent", MessageCode.INTERNAL_ERROR, async () => {
      const [membership] = await this.db
        .select({ teamId: projectTeamMembers.team_id })
        .from(projectTeamMembers)
        .where(and(
          eq(projectTeamMembers.subject_id, subjectId),
          eq(projectTeamMembers.student_id, studentId),
        ));
      if (!membership) return null;
      const team = await this.getById(membership.teamId);
      if (!team.ok) return team;
      return team.value;
    });
  }
}
