import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { projectTeamMembers, projectTeams, quizTeamWindows, quizzes } from "../../db/schema";
import type {
  IQuizTeamWindowRepository,
  ResolvedTeamWindow,
} from "../../../Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import type { QuizTeamWindowDto } from "../../../Domain/dto/knowledge/QuizTeamWindowDto";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class QuizTeamWindowRepository implements IQuizTeamWindowRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async listByQuiz(quizId: number): Promise<Result<QuizTeamWindowDto[]>> {
    try {
      const rows = await this.db
        .select({
          teamId: quizTeamWindows.team_id,
          teamName: projectTeams.name,
          opensAt: quizTeamWindows.opensAt,
          closesAt: quizTeamWindows.closesAt,
          updatedAt: quizTeamWindows.updatedAt,
        })
        .from(quizTeamWindows)
        .innerJoin(projectTeams, eq(quizTeamWindows.team_id, projectTeams.id))
        .where(eq(quizTeamWindows.quiz_id, quizId))
        .orderBy(asc(projectTeams.name), asc(projectTeams.id));
      return Ok(rows);
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.listByQuiz]", err);
      return Err("Greška pri učitavanju termina po timovima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsert(
    quizId: number,
    teamId: number,
    opensAt: Date | null,
    closesAt: Date | null,
  ): Promise<Result<QuizTeamWindowDto>> {
    try {
      // ON CONFLICT against uq_quiz_team_windows_quiz_team: one round trip, and safe when two
      // assistants save the same team at once (last write wins rather than a unique violation).
      const [row] = await this.db
        .insert(quizTeamWindows)
        .values({ quiz_id: quizId, team_id: teamId, opensAt, closesAt })
        .onConflictDoUpdate({
          target: [quizTeamWindows.quiz_id, quizTeamWindows.team_id],
          set: { opensAt, closesAt, updatedAt: new Date() },
        })
        .returning();

      const [team] = await this.db
        .select({ name: projectTeams.name })
        .from(projectTeams)
        .where(eq(projectTeams.id, teamId));

      return Ok({
        teamId: row.team_id,
        teamName: team?.name ?? "",
        opensAt: row.opensAt,
        closesAt: row.closesAt,
        updatedAt: row.updatedAt,
      });
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.upsert]", err);
      return Err("Greška pri čuvanju termina tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async remove(quizId: number, teamId: number): Promise<Result<boolean>> {
    try {
      const deleted = await this.db
        .delete(quizTeamWindows)
        .where(and(eq(quizTeamWindows.quiz_id, quizId), eq(quizTeamWindows.team_id, teamId)))
        .returning({ id: quizTeamWindows.id });
      return Ok(deleted.length > 0);
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.remove]", err);
      return Err("Greška pri brisanju termina tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async teamBelongsToQuizSubject(quizId: number, teamId: number): Promise<Result<boolean>> {
    try {
      // Guards against attaching a window from another subject's team. Joining quizzes to
      // project_teams on subject_id is the whole check, so it stays one round trip.
      const rows = await this.db
        .select({ one: sql<number>`1` })
        .from(quizzes)
        .innerJoin(projectTeams, eq(projectTeams.subject_id, quizzes.subject_id))
        .where(and(eq(quizzes.id, quizId), eq(projectTeams.id, teamId)))
        .limit(1);
      return Ok(rows.length > 0);
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.teamBelongsToQuizSubject]", err);
      return Err("Greška pri proveri tima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findForStudent(quizId: number, studentId: number): Promise<Result<ResolvedTeamWindow | null>> {
    try {
      // ONE query, not "list the student's teams then look up a window per team". Quiz start is a
      // hot path under the Aiven connection cap, so a per-team fan-out is not acceptable here.
      //
      // `LIMIT 1` with `ORDER BY team id` makes the multi-team case deterministic. Today it cannot
      // arise — uq_project_team_members_subject_student allows one team per student per subject,
      // and a quiz has exactly one subject — but pinning the order means behaviour stays defined
      // if that constraint is ever relaxed, instead of silently depending on physical row order.
      const rows = await this.db
        .select({
          teamId: quizTeamWindows.team_id,
          teamName: projectTeams.name,
          opensAt: quizTeamWindows.opensAt,
          closesAt: quizTeamWindows.closesAt,
        })
        .from(quizTeamWindows)
        .innerJoin(projectTeams, eq(quizTeamWindows.team_id, projectTeams.id))
        .innerJoin(
          projectTeamMembers,
          and(
            eq(projectTeamMembers.team_id, quizTeamWindows.team_id),
            eq(projectTeamMembers.student_id, studentId),
          ),
        )
        .where(eq(quizTeamWindows.quiz_id, quizId))
        .orderBy(asc(quizTeamWindows.team_id))
        .limit(1);

      return Ok(rows[0] ?? null);
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.findForStudent]", err);
      return Err("Greška pri učitavanju termina kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
