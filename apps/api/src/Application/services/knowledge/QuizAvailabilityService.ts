import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizTeamWindowRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import type { IQuizAvailabilityService } from "../../../Domain/services/knowledge/IQuizAvailabilityService";
import type {
  EffectiveQuizWindowDto,
  QuizTeamWindowDto,
  QuizTeamWindowListDto,
  SetQuizTeamWindowDto,
} from "../../../Domain/dto/knowledge/QuizTeamWindowDto";

/**
 * Per-team quiz availability windows (proposal #52).
 *
 * ── PRECEDENCE RULE (the decision this feature turns on) ───────────────────────────────────────
 *
 *   1. If the student's team has an override row for this quiz, that row's `opensAt`/`closesAt`
 *      are the student's window, WHOLESALE. The quiz's global window is not consulted at all —
 *      not even for a bound the override leaves `null`.
 *   2. Otherwise the quiz's global `opensAt`/`closesAt` apply, unchanged.
 *   3. A student in no team is case 2. A student whose team has no override row is case 2.
 *
 * WHY WHOLESALE REPLACEMENT AND NOT A FIELD-BY-FIELD MERGE
 * -------------------------------------------------------
 * Moodle merges group overrides per field, taking the most lenient value of each (earliest open,
 * latest close). That can hand a student an effective window that appears in no override the
 * teacher actually wrote — and, worse for us, it can only ever WIDEN access relative to what the
 * assistant typed, which is exactly the silent widening this feature must not do.
 *
 * Canvas takes the coarser route: one override card wins outright over the base dates. We follow
 * Canvas. The assistant-facing promise becomes literal — the two timestamps shown on a team's row
 * are the two timestamps that team gets, and no combination of global window and override can
 * produce a third window that was never written down. That is also why `listWindows` returns the
 * global window alongside the overrides: the UI shows both so the replacement is visible, not
 * inferred.
 *
 * WHY NO PER-STUDENT TIER
 * -----------------------
 * Canvas and Moodle both put an individual-student override above the group one. We deliberately
 * stop at the team tier: proposal #52 asks for group windows, and a second tier would need its own
 * table, its own UI, and a second precedence rule to explain. Team-only keeps the rule statable in
 * one sentence. If per-student windows are ever needed they slot in above this one without
 * changing what is written here.
 *
 * MULTIPLE TEAMS
 * --------------
 * Structurally impossible today: `uq_project_team_members_subject_student` allows a student at
 * most one team per subject, and a quiz belongs to exactly one subject. The repository still
 * orders by team id and takes the first row, so if that constraint is ever relaxed the outcome is
 * defined (lowest team id wins) rather than dependent on physical row order — and it is a
 * *single* team's window that wins, never a blend of two, which keeps rule 1 true.
 */
export class QuizAvailabilityService implements IQuizAvailabilityService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly windowRepo: IQuizTeamWindowRepository,
  ) {}

  /**
   * Ownership gate for every assistant-facing method. The assistant id is the JWT `sub` passed
   * down from the route — never anything from the request body or params — so a forged team or
   * quiz id cannot widen who the caller is.
   */
  private async assertOwner(assistantId: number, quizId: number): Promise<Result<void>> {
    const owner = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!owner.ok) return owner;
    if (!owner.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  async listWindows(assistantId: number, quizId: number): Promise<Result<QuizTeamWindowListDto>> {
    const owned = await this.assertOwner(assistantId, quizId);
    if (!owned.ok) return owned;

    const quiz = await this.quizReadRepo.findById(quizId);
    if (!quiz.ok) return quiz;
    if (!quiz.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);

    const overrides = await this.windowRepo.listByQuiz(quizId);
    if (!overrides.ok) return overrides;

    return Ok({
      quizId,
      globalOpensAt: quiz.value.opensAt,
      globalClosesAt: quiz.value.closesAt,
      overrides: overrides.value,
    });
  }

  async setTeamWindow(
    assistantId: number,
    quizId: number,
    teamId: number,
    dto: SetQuizTeamWindowDto,
  ): Promise<Result<QuizTeamWindowDto>> {
    const owned = await this.assertOwner(assistantId, quizId);
    if (!owned.ok) return owned;

    // The team must belong to the quiz's subject. Without this an owner of quiz A could attach a
    // window to a team from a subject they have nothing to do with, leaking that team's existence
    // and letting its members' access be changed from outside their subject.
    const belongs = await this.windowRepo.teamBelongsToQuizSubject(quizId, teamId);
    if (!belongs.ok) return belongs;
    if (!belongs.value) return ErrCode(MessageCode.TEAM_NOT_FOUND);

    const opensAt = dto.opensAt ? new Date(dto.opensAt) : null;
    const closesAt = dto.closesAt ? new Date(dto.closesAt) : null;
    if (opensAt && Number.isNaN(opensAt.getTime())) return ErrCode(MessageCode.QUIZ_WINDOW_INVALID);
    if (closesAt && Number.isNaN(closesAt.getTime())) return ErrCode(MessageCode.QUIZ_WINDOW_INVALID);
    // An inverted window would close before it opens, which resolves to "never available" — a
    // silent lockout rather than the schedule the assistant meant. Reject it instead.
    if (opensAt && closesAt && closesAt <= opensAt) return ErrCode(MessageCode.QUIZ_WINDOW_INVALID);

    return this.windowRepo.upsert(quizId, teamId, opensAt, closesAt);
  }

  async clearTeamWindow(assistantId: number, quizId: number, teamId: number): Promise<Result<void>> {
    const owned = await this.assertOwner(assistantId, quizId);
    if (!owned.ok) return owned;

    const removed = await this.windowRepo.remove(quizId, teamId);
    if (!removed.ok) return removed;
    if (!removed.value) return ErrCode(MessageCode.TEAM_NOT_FOUND);
    return Ok(undefined);
  }

  async resolveForStudent(quizId: number, studentId: number): Promise<Result<EffectiveQuizWindowDto>> {
    const quiz = await this.quizReadRepo.findById(quizId);
    if (!quiz.ok) return quiz;
    if (!quiz.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);

    const override = await this.windowRepo.findForStudent(quizId, studentId);
    if (!override.ok) return override;

    // Rule 1: the override replaces both bounds. Note the branch keys off the ROW existing, not
    // off its timestamps being non-null — a row with both bounds null is a deliberate "this team
    // has no time restriction" and must not fall through to the global window.
    if (override.value) {
      return Ok({
        quizId,
        opensAt: override.value.opensAt,
        closesAt: override.value.closesAt,
        source: "team",
        teamId: override.value.teamId,
        teamName: override.value.teamName,
      });
    }

    // Rules 2 and 3.
    return Ok({
      quizId,
      opensAt: quiz.value.opensAt,
      closesAt: quiz.value.closesAt,
      source: "global",
      teamId: null,
      teamName: null,
    });
  }

  async isOpenForStudent(quizId: number, studentId: number, at: Date = new Date()): Promise<Result<boolean>> {
    const window = await this.resolveForStudent(quizId, studentId);
    if (!window.ok) return window;
    return Ok(isWithinWindow(window.value.opensAt, window.value.closesAt, at));
  }
}

/**
 * Inclusive on both bounds: a student clicking at exactly `opensAt` is in, and one clicking at
 * exactly `closesAt` is in. This matches the existing global-window semantics in
 * `QuizReadRepository.getQuizStatus`, which uses strict `<` / `>` to decide draft/closed and so
 * treats both boundary instants as open. Keeping them identical means the per-team path cannot
 * disagree with the badge the student already sees.
 */
export function isWithinWindow(opensAt: Date | null, closesAt: Date | null, at: Date): boolean {
  if (opensAt && at < opensAt) return false;
  if (closesAt && at > closesAt) return false;
  return true;
}
