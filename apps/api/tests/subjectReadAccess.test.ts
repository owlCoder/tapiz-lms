import { test } from "node:test";
import assert from "node:assert/strict";
import "./testLifecycle";
import type { SubjectCaller } from "../src/Application/services/shared/SubjectAccessGuard";

process.env.JWT_SECRET = "test-secret";

/** Who may reach a subject's content: its enrolled students, its teachers and faculty staff. */

const SUBJECT_ID = 3;
const ENROLLED: SubjectCaller = { id: 1, role: "student" };
const STRANGER: SubjectCaller = { id: 2, role: "student" };
const TEACHER: SubjectCaller = { id: 1, role: "assistant" };
const OTHER_TEACHER: SubjectCaller = { id: 2, role: "assistant" };

const ok = <T>(value: T) => ({ ok: true as const, value });

async function buildGuard() {
  const { SubjectAccessGuard } = await import("../src/Application/services/shared/SubjectAccessGuard");
  return new SubjectAccessGuard(
    { hasAccess: async (assistantId: number) => ok(assistantId === TEACHER.id) } as never,
    { isStudentEnrolled: async (studentId: number) => ok(studentId === ENROLLED.id) } as never,
  );
}

test("subject access: enrolled students, the subject's teachers and staff only", async () => {
  const guard = await buildGuard();
  const allowed = async (caller: SubjectCaller) => (await guard.ensure(SUBJECT_ID, caller)).ok;

  assert.equal(await allowed(ENROLLED), true);
  assert.equal(await allowed(TEACHER), true);
  assert.equal(await allowed({ id: 9, role: "faculty_manager" }), true);
  assert.equal(await allowed(STRANGER), false);
  assert.equal(await allowed(OTHER_TEACHER), false);
});

async function buildPosts(post: Record<string, unknown>) {
  const { PostBaseService } = await import("../src/Application/services/post/PostBaseService");
  const votes: number[] = [];
  const repo = {
    findById: async () => ok({ subject_id: SUBJECT_ID, publishAt: null, expiresAt: null, isPublished: true, ...post }),
    votePoll: async (_postId: number, studentId: number) => { votes.push(studentId); return ok(undefined); },
  };
  return { posts: new PostBaseService(repo as never, {} as never, await buildGuard()), votes };
}

test("posts: an outsider can neither read one nor vote on it", async () => {
  const { posts, votes } = await buildPosts({});

  assert.equal((await posts.getById(1, STRANGER.id, STRANGER)).ok, false);
  assert.equal((await posts.getById(1, null, OTHER_TEACHER)).ok, false);
  assert.equal((await posts.votePoll(STRANGER.id, 1, 1)).ok, false);
  assert.deepEqual(votes, []);
  assert.equal((await posts.votePoll(ENROLLED.id, 1, 1)).ok, true);
});

test("posts: a draft or a scheduled post is not readable by students", async () => {
  for (const hidden of [{ isPublished: false }, { publishAt: new Date(Date.now() + 86_400_000) }]) {
    const { posts } = await buildPosts(hidden);
    assert.equal((await posts.getById(1, ENROLLED.id, ENROLLED)).ok, false);
    assert.equal((await posts.getById(1, null, TEACHER)).ok, true);
  }
});

test("quizzes: questions from a bank the teacher cannot open are refused", async () => {
  const { QuizCrudService } = await import("../src/Application/services/knowledge/QuizCrudService");
  let created = 0;
  const service = new QuizCrudService(
    {} as never,
    { create: async () => { created += 1; return ok({}); } } as never,
    { isOwner: async (bankId: number) => ok(bankId === 1) } as never,
    {} as never,
    { findBankIdsByQuestionIds: async () => ok([1, 2]) },
    await buildGuard(),
  );

  const result = await service.createQuiz(TEACHER.id, SUBJECT_ID, {
    title: "Borrowed",
    opensAt: "2026-01-01T00:00:00.000Z",
    closesAt: "2026-02-01T00:00:00.000Z",
    questionIds: [1, 2],
  });

  assert.equal(result.ok, false);
  assert.equal(created, 0);
});

test("teams: a score column of another subject cannot be linked", async () => {
  const { TeamService } = await import("../src/Application/services/team/TeamService");
  let created = 0;
  const service = new TeamService(
    { create: async () => { created += 1; return ok({}); } } as never,
    { hasAccess: async () => ok(true) } as never,
    {} as never,
    { findColumnById: async () => ok({ sheet: { subject: { id: SUBJECT_ID + 1 } } }) } as never,
  );

  assert.equal((await service.create(TEACHER.id, SUBJECT_ID, "Team", 5)).ok, false);
  assert.equal(created, 0);
});

test("attendance: a student's own history carries no session QR token", async () => {
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const service = new AttendanceBaseService(
    { findByStudentAndSubject: async () => ok([{ id: 1, session: { qrToken: "live-code", sessionNumber: 1 } }]) } as never,
    {} as never,
    { findStudentViewBySubject: async () => ok([]) } as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  const result = await service.getMyAttendance(ENROLLED.id, SUBJECT_ID);

  assert.equal(result.ok && result.value.attendances[0].session?.qrToken, "");
});

test("password: changing it ends the other sessions, resetting it ends all of them", async () => {
  const { AuthService } = await import("../src/Application/services/auth/AuthService");
  const calls: unknown[][] = [];
  const sessions = {
    revokeOtherSessions: async (...args: unknown[]) => { calls.push(["others", ...args]); },
    revokeAll: async (...args: unknown[]) => { calls.push(["all", ...args]); },
  };
  const account = {
    changePassword: async () => ok(undefined),
    confirmPasswordReset: async () => ok({ userId: 4 }),
  };
  const auth = new AuthService(account as never, account as never, {} as never, {} as never, {} as never, sessions as never);

  await auth.changeStudentPassword(4, { currentPassword: "a", newPassword: "b" }, "this-device");
  await auth.confirmPasswordReset("token", "new");

  assert.deepEqual(calls, [
    ["others", { userId: 4, role: "student" }, "this-device"],
    ["all", { userId: 4, role: "student" }],
  ]);
});

test("profile: nobody moves their own account to another faculty", async () => {
  const { AssistantBaseService } = await import("../src/Application/services/assistant/AssistantBaseService");
  const link = { universityId: 1, facultyId: 1, departmentId: null, chairId: null };
  const service = new AssistantBaseService({ findById: async () => ok({ ...link }) } as never);

  assert.equal((await service.updateInstitution(1, { ...link, facultyId: 2 })).ok, false);
  assert.equal((await service.updateInstitution(1, link)).ok, true);
});
