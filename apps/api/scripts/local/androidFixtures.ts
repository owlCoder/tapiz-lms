/** Idempotent Android QA content, scoped to the existing demo institution on the isolated local API. */
import { z } from "zod";
import mysql, { type RowDataPacket } from "mysql2/promise";
import Redis from "ioredis";

const base = "http://127.0.0.1:3001/api";
const marker = "Android QA";
if (process.env.TAPIZ_LOCAL_STACK !== "tapiz-mysql-local" || process.env.DB_HOST !== "127.0.0.1" || process.env.DB_NAME !== "tapiz_app") {
  throw new Error("Android fixtures require the isolated local MySQL stack.");
}
const identified = z.object({ id: z.int().positive() }).passthrough();
const rowList = z.union([z.array(z.record(z.string(), z.unknown())), z.object({ data: z.array(z.record(z.string(), z.unknown())) })]);
async function request(path: string, token?: string, method = "GET", body?: unknown): Promise<unknown> {
  const response = await fetch(`${base}${path}`, {
    method, redirect: "error", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const error = z.object({ code: z.string().optional() }).safeParse(await response.json().catch(() => ({})));
    throw new Error(`${method} ${path}: HTTP ${response.status} (${error.success ? error.data.code ?? "unknown" : "unknown"})`);
  }
  return response.json();
}
async function rows(path: string, token: string) {
  const result = rowList.parse(await request(path, token));
  return Array.isArray(result) ? result : result.data;
}
async function waitForSubmitted(quizId: number, studentToken: string, expected: number) {
  for (let retry = 0; retry < 20; retry++) {
    if ((await rows(`/knowledge/quizzes/${quizId}/my-attempts`, studentToken)).length >= expected) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Local demo quiz history did not flush");
}
async function signIn(email: string) {
  return z.object({ token: z.string() }).parse(await request("/auth/login", undefined, "POST", { email, password: "DemoLozinka123!" })).token;
}
async function enableDemoLicense() {
  if (process.env.DB_PORT !== "13306" || process.env.VALKEY_URL !== "redis://127.0.0.1:16379") throw new Error("Local services only");
  const connection = await mysql.createConnection({ host: process.env.DB_HOST, port: 13306, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: "tapiz_app" });
  try {
    const [faculties] = await connection.query<Array<RowDataPacket & { id: number }>>(
      "SELECT id FROM faculties WHERE contact_email = ?", ["fakultet@demo.tapiz.local"]);
    const faculty = faculties[0];
    if (!faculty || faculties.length !== 1) throw new Error("Seed the isolated demo faculty first");
    await connection.execute("INSERT IGNORE INTO subject_assistants (subject_id, assistant_id) SELECT s.id, s.assistant_id FROM subjects s INNER JOIN assistants a ON a.id = s.assistant_id WHERE a.email = ? AND s.code LIKE 'DEMO-%'", ["asistent@demo.tapiz.local"]);
    // Institutional calendar seed bypasses no auth: writes only this isolated demo faculty.
    await connection.execute("INSERT INTO academic_calendar_periods (scope_type, scope_id, academic_year, kind, name, starts_at, ends_at, created_by_user_id, updated_by_user_id) SELECT 'faculty', ?, '2026/2027', 'teaching', 'Android QA Nastava', UTC_TIMESTAMP() - INTERVAL 7 DAY, UTC_TIMESTAMP() + INTERVAL 30 DAY, fm.id, fm.id FROM faculty_managers fm WHERE fm.email = ? AND fm.faculty_id = ? AND NOT EXISTS (SELECT 1 FROM academic_calendar_periods p WHERE p.scope_type = 'faculty' AND p.scope_id = ? AND p.name = 'Android QA Nastava')", [faculty.id, "uprava@demo.tapiz.local", faculty.id, faculty.id]);
    const key = "ANDROID-QA-LOCAL-LICENSE";
    const expiresAt = new Date(Date.now() + 365 * 86_400_000);
    await connection.execute("INSERT INTO licenses (`key`, plan, status, bound_type, bound_id, notes, activated_at, expires_at) VALUES (?, 'institution', 'active', 'faculty', ?, 'Android QA local fixture', UTC_TIMESTAMP(), ?) ON DUPLICATE KEY UPDATE status = 'active', expires_at = VALUES(expires_at)", [key, faculty.id, expiresAt]);
    await connection.execute("UPDATE faculties SET plan = 'institution', license_active = 1, license_id = (SELECT id FROM licenses WHERE `key` = ?), license_expires_at = ? WHERE id = ? AND contact_email = ?", [key, expiresAt, faculty.id, "fakultet@demo.tapiz.local"]);
    const cache = new Redis(process.env.VALKEY_URL);
    try { await cache.del(`${process.env.CACHE_PREFIX}:license:faculty:${faculty.id}`, `${process.env.CACHE_PREFIX}:institution:faculty:${faculty.id}`); }
    finally { await cache.quit(); }
  } finally { await connection.end(); }
}
async function main() {
  await enableDemoLicense();
  const assistant = await signIn("asistent@demo.tapiz.local");
  const student = await signIn("student01@demo.tapiz.local");
  await request("/licenses/current", assistant);
  const subject = (await rows("/subjects/my", assistant)).find((row) => String(row.code).startsWith("DEMO-"));
  const subjectId = identified.parse(subject).id;
  const now = Date.now();
  const future = (days: number) => new Date(now + days * 86_400_000).toISOString();
  const terms = await rows(`/exams/subjects/${subjectId}/terms`, assistant);
  for (const suffix of ["A", "B"]) {
    const body = { name: `${marker} Ispit ${suffix}`, examAt: future(3), registrationDeadline: future(2), maxSeats: 24, location: "Demo sala" };
    const term = terms.find((row) => row.name === body.name);
    if (term) await request(`/exams/terms/${identified.parse(term).id}`, assistant, "PATCH", body);
    else await request(`/exams/subjects/${subjectId}/terms`, assistant, "POST", body);
  }
  const weeks = await rows(`/syllabus/subjects/${subjectId}`, assistant);
  if (!weeks.some((row) => row.title === `${marker} Uvod`)) await request(`/syllabus/subjects/${subjectId}`, assistant, "POST", {
    weekNumber: 51, title: `${marker} Uvod`, description: "Probni plan rada na lokalnim podacima.", materialIds: [],
  });
  const teams = await rows(`/teams/subjects/${subjectId}`, assistant);
  let team = teams.find((row) => row.name === `${marker} Tim`);
  if (!team) team = identified.parse(await request(`/teams/subjects/${subjectId}`, assistant, "POST", { name: `${marker} Tim` }));
  const firstStudent = z.object({ sub: z.coerce.number().int().positive() }).parse(
    JSON.parse(Buffer.from(student.split(".")[1]!, "base64url").toString("utf8"))).sub;
  const members = Array.isArray(team.members) ? team.members : [];
  if (!members.some((member) => z.object({ studentId: z.int() }).parse(member).studentId === firstStudent)) {
    const myTeam = await request(`/teams/subjects/${subjectId}/my`, student);
    if (myTeam === null) await request(`/teams/${identified.parse(team).id}/members`, assistant, "POST", { studentId: firstStudent });
  }
  const banks = await rows(`/knowledge/banks/subject/${subjectId}`, assistant);
  let bank = banks.find((row) => row.name === `${marker} Banka`);
  if (!bank) bank = identified.parse(await request(`/knowledge/banks/subject/${subjectId}`, assistant, "POST", { name: `${marker} Banka` }));
  const bankId = identified.parse(bank).id;
  let questions = await rows(`/knowledge/banks/${bankId}/questions`, assistant);
  if (questions.length === 0) {
    await request(`/knowledge/banks/${bankId}/questions`, assistant, "POST", {
      text: `${marker}: 2 + 2?`, type: "single", points: 1.5,
      options: [{ text: "4", is_correct: true }, { text: "5", is_correct: false }],
    });
    questions = await rows(`/knowledge/banks/${bankId}/questions`, assistant);
  }
  const questionIds = questions.map((row) => identified.parse(row).id);
  const quizzes = await rows(`/knowledge/quizzes/subject/${subjectId}`, assistant);
  const quizBody = { title: `${marker} Kviz`, questionIds, opensAt: future(-1), closesAt: future(7), maxAttempts: 1000,
    durationMinutes: 10, showResultsAfter: "submission", showDetailedResults: true, shuffleQuestions: false, shuffleOptions: false };
  const quiz = quizzes.find((row) => row.title === quizBody.title);
  if (!quiz) await request(`/knowledge/quizzes/subject/${subjectId}`, assistant, "POST", quizBody);
  else await request(`/knowledge/quizzes/${identified.parse(quiz).id}`, assistant, "PATCH", quizBody);
  // Submitted histories for the Android read-only review flow. All belong to the same DEMO subject.
  const attemptSchema = z.object({ attemptId: z.int(), questions: z.array(z.object({
    id: z.int(), options: z.array(z.object({ id: z.int(), text: z.string() })),
  })) });
  for (const variant of ["Istorija zatvorena", "Odloženi detalji", "Istorija prazna"]) {
    const title = `${marker} ${variant}`;
    const body = { ...quizBody, title, opensAt: future(-3), showResultsAfter: variant === "Odloženi detalji" ? "closing" : "submission" };
    const found = quizzes.find((row) => row.title === title);
    const id = identified.parse(found ?? await request(`/knowledge/quizzes/subject/${subjectId}`, assistant, "POST", body)).id;
    await request(`/knowledge/quizzes/${id}`, assistant, "PATCH", body);
    const count = variant === "Istorija zatvorena" ? 2 : variant === "Odloženi detalji" ? 1 : 0;
    const previous = await rows(`/knowledge/quizzes/${id}/my-attempts`, student);
    for (let i = previous.length; i < count; i++) {
      const attempt = attemptSchema.parse(await request(`/knowledge/quizzes/${id}/start`, student, "POST"));
      await request(`/knowledge/attempts/${attempt.attemptId}/submit`, student, "POST", {
        answers: attempt.questions.map((question) => ({ questionId: question.id,
          selectedOptions: [question.options.find((option) => option.text === (i === 0 && count === 2 ? "5" : "4"))!.id] })),
      });
      // A second start must wait for the submitted attempt to leave the write-behind buffer.
      await waitForSubmitted(id, student, i + 1);
    }
    if (variant === "Istorija zatvorena") await request(`/knowledge/quizzes/${id}`, assistant, "PATCH", { closesAt: future(-1) });
  }
  const published = await rows("/published-flashcards/mine", assistant);
  let set = published.find((row) => row.name === `${marker} Objavljene kartice`);
  if (!set) set = identified.parse(await request(`/published-flashcards/bank/${bankId}`, assistant, "POST", {
    name: `${marker} Objavljene kartice`, subjectId, questionIds,
  }));
  await request(`/published-flashcards/${identified.parse(set).id}/publish`, assistant, "PATCH", { published: true });
  const practical = await rows(`/knowledge/practical/subject/${subjectId}`, assistant);
  const practicalBody = { title: `${marker} Praktični rad`, description: "Lokalna provera predaje i ocenjivanja.", uploadsOpenAt: future(-1), uploadsCloseAt: future(7), maxFileSizeMb: 2, allowedMimeTypes: ["application/pdf", "text/plain"] };
  const activity = practical.find((row) => row.title === practicalBody.title);
  if (activity) await request(`/knowledge/practical/${identified.parse(activity).id}`, assistant, "PATCH", practicalBody);
  else await request(`/knowledge/practical/subject/${subjectId}`, assistant, "POST", practicalBody);
  const posts = await rows(`/posts/subject/${subjectId}`, assistant);
  if (!posts.some((row) => row.title === `${marker} Objava`)) await request(`/posts/subject/${subjectId}`, assistant, "POST", {
    title: `${marker} Objava`, content: "Lokalna provera objava i čitljivosti sadržaja.", isPublished: true,
  });
  if (!posts.some((row) => row.title === `${marker} Anketa`)) await request(`/posts/subject/${subjectId}`, assistant, "POST", {
    title: `${marker} Anketa`, content: "Demo anketa: izaberi termin.", isPublished: true,
    pollOptions: [{ label: "Android QA Jutro" }, { label: "Android QA Popodne" }], pollClosesAt: future(7),
  });
  console.log("Android demo fixtures ready: exams, syllabus, team, quiz, published flashcards posts, poll, practical work and academic calendar. Local data only.");
}
void main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Fixture failure"); process.exitCode = 1; });
