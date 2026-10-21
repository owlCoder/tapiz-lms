import {
  assertLocalStack, call, clientErrors, emulatorReport, emulatorStats, hasFailures, loadClass, mint, openLocalConnection,
  option, samples, sleep, startThreadSampler, summarizeSamples, waitUntilDurable,
} from "./burstHarness";

/**
 * Exam scenario against the local Vercel emulator, same stack and guards as classBurst.ts:
 *
 *   1. the assistant imports a 20-question bank and creates a quiz that is open now;
 *   2. every enrolled student (or --students N) starts the attempt within --spread seconds;
 *   3. everyone submits at the same moment (time is up), answering at random;
 *   4. measures until every accepted submission has `submittedAt` in MySQL `quiz_attempts`
 *      (submissions are buffered in Valkey and written behind, like QR scans).
 *
 * Each run creates one bank and one quiz on the subject in the local database.
 *
 *   npm run local:quiz-burst --workspace=apps/api -- [--students 184] [--subject <id>] [--spread 5]
 */
assertLocalStack("quizBurst");

type StartedAttempt = { attemptId: number; questions: Array<{ id: number; options: Array<{ id: number }> }> };

async function main(): Promise<void> {
  const conn = await openLocalConnection();
  const monitor = await openLocalConnection();
  const threads = startThreadSampler(monitor);
  try {
    const { subject, assistant, students } = await loadClass(conn);
    const assistantToken = mint("assistant", assistant);
    const before = await emulatorStats();

    // 1. Bank + quiz.
    const runLabel = new Date().toISOString().slice(0, 19);
    const imported = await call("assistant:bank-import", assistantToken, `/knowledge/banks/subject/${subject.id}/import`, {
      method: "POST",
      body: JSON.stringify({
        name: `Opterećenje ${runLabel}`,
        questions: Array.from({ length: 20 }, (_, q) => ({
          text: `Pitanje ${q + 1}`, type: "single", points: 1,
          options: Array.from({ length: 4 }, (_, o) => ({ text: `Odgovor ${o + 1}`, is_correct: o === q % 4 })),
        })),
      }),
    });
    if (!imported?.ok) throw new Error(`bank import failed with ${imported?.status ?? "no response"}: ${await imported?.text()}`);
    const bank = await imported.json() as { id: number };
    const [questionRows] = await conn.query("SELECT id FROM questions WHERE bank_id = ? ORDER BY id", [bank.id]);
    const created = await call("assistant:quiz-create", assistantToken, `/knowledge/quizzes/subject/${subject.id}`, {
      method: "POST",
      body: JSON.stringify({
        title: `Kolokvijum ${runLabel}`, questionIds: (questionRows as Array<{ id: number }>).map((row) => row.id),
        opensAt: new Date(Date.now() - 60_000).toISOString(), closesAt: new Date(Date.now() + 3_600_000).toISOString(),
        durationMinutes: 45, shuffleQuestions: true, shuffleOptions: true,
      }),
    });
    if (!created?.ok) throw new Error(`quiz create failed with ${created?.status ?? "no response"}: ${await created?.text()}`);
    const quiz = await created.json() as { id: number };

    // 2. Students start within the spread window.
    const spreadMs = Number(option("spread") ?? 5) * 1000;
    const startPhase = performance.now();
    const attempts = await Promise.all(students.map(async (student) => {
      const token = mint("student", student);
      await sleep(Math.random() * spreadMs);
      const started = await call("student:quiz-start", token, `/knowledge/quizzes/${quiz.id}/start`, { method: "POST", body: "{}" });
      return started?.ok ? { token, attempt: await started.json() as StartedAttempt } : null;
    }));
    const startMs = performance.now() - startPhase;

    // 3. Time is up: everyone submits at once.
    const submitStarted = performance.now();
    await Promise.all(attempts.filter((entry) => entry !== null).map(({ token, attempt }) =>
      call("student:quiz-submit", token, `/knowledge/attempts/${attempt.attemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({
          answers: attempt.questions.map((question) => ({
            questionId: question.id,
            selectedOptions: [question.options[Math.floor(Math.random() * question.options.length)].id],
          })),
        }),
      })));
    const submitMs = performance.now() - submitStarted;

    // 4. Until every accepted submission is durable.
    const accepted = samples.filter((s) => s.label === "student:quiz-submit" && s.status >= 200 && s.status < 300).length;
    const durable = await waitUntilDurable(async () => {
      const [rows] = await conn.query("SELECT COUNT(*) AS n FROM quiz_attempts WHERE quiz_id = ? AND submittedAt IS NOT NULL", [quiz.id]);
      return Number((rows as Array<{ n: number }>)[0].n);
    }, accepted, submitStarted);
    const after = await emulatorStats();

    process.stdout.write(JSON.stringify({
      subject: { id: subject.id, enrolled: subject.enrolled }, students: students.length, quizId: quiz.id,
      startPhaseMs: Math.round(startMs), submitBurstMs: Math.round(submitMs), acceptedSubmissions: accepted, durableSubmissions: durable.reached,
      allDurableAfterMs: durable.ms < 0 ? "not within 90 s" : durable.ms,
      clientSocketErrors: clientErrors, mysqlThreadsConnectedPeak: await threads.stop(),
      emulator: emulatorReport(before, after), requests: summarizeSamples(),
    }, null, 2) + "\n");
    if (hasFailures() || durable.ms < 0) process.exitCode = 1;
  } finally {
    await threads.stop();
    await conn.end();
    await monitor.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`quizBurst failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
