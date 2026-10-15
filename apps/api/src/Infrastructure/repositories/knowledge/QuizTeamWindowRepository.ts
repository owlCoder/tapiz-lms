import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { projectTeamMembers, projectTeams, quizTeamWindows, quizzes } from "../../db/schema";
import type {
  IQuizTeamWindowRepository,
  ResolvedTeamWindow,
} from "../../../Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import type { QuizTeamWindowDto } from "../../../Domain/dto/knowledge/QuizTeamWindowDto";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { cacheWithFallback } from "../../cache/cacheWithFallback";
import { invalidate } from "../../cache/cacheHelper";
import { quizHasTeamWindowsKey } from "../../cache/quizCacheKeys";

// Short on purpose: if an invalidation is ever lost, a stale "no overrides" marker fails open for at
// most this long. One count query per quiz per minute is still negligible next to one per student.
const HAS_TEAM_WINDOWS_TTL_S = 60;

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
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
      // Awaited before returning: a stale "no overrides" marker would let students of this team
      // through on the global window, i.e. fail open on exactly the gate the override exists for.
      await invalidate(quizHasTeamWindowsKey(quizId));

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
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async remove(quizId: number, teamId: number): Promise<Result<boolean>> {
    try {
      const deleted = await this.db
        .delete(quizTeamWindows)
        .where(and(eq(quizTeamWindows.quiz_id, quizId), eq(quizTeamWindows.team_id, teamId)))
        .returning({ id: quizTeamWindows.id });
      await invalidate(quizHasTeamWindowsKey(quizId));
      return Ok(deleted.length > 0);
    } catch (err) {
      this.logger.error("[QuizTeamWindowRepository.remove]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  private async quizHasTeamWindows(quizId: number): Promise<boolean> {
    const marker = await cacheWithFallback<"1" | "0">({
      key: quizHasTeamWindowsKey(quizId),
      ttlSeconds: HAS_TEAM_WINDOWS_TTL_S,
      fetch: async () => {
        const rows = await this.db
          .select({ one: sql<number>`1` })
          .from(quizTeamWindows)
          .where(eq(quizTeamWindows.quiz_id, quizId))
          .limit(1);
        return rows.length > 0 ? "1" : "0";
      },
      serialize: (value) => value,
      deserialize: (raw) => (raw === "0" ? "0" : "1"),
    });
    return marker === "1";
  }

  async findForStudent(quizId: number, studentId: number): Promise<Result<ResolvedTeamWindow | null>> {
    try {
      // Almost no quiz has team overrides, yet this ran a 3-table join for every student starting
      // every quiz. A per-quiz marker (shared by all students, invalidated by upsert/remove) lets
      // the common case skip the query. A failed count throws into the catch below, so the lookup
      // still fails closed.
      if (!(await this.quizHasTeamWindows(quizId))) return Ok(null);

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
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
