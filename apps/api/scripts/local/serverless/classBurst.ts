import { execFileSync } from "node:child_process";
import {
  argv, assertLocalStack, call, clientErrors, emulatorReport, emulatorStats, hasFailures, loadClass, mint, openLocalConnection,
  option, samples, sleep, startThreadSampler, summarizeSamples, waitUntilDurable,
} from "./burstHarness";

/**
 * Lecture-hall scenario against the local Vercel emulator (vercelEmulator.ts) on the
 * production-shaped stack (compose.aiven-free.yaml), with real identities from the local
 * `tapiz_app` copy. Tokens are minted with the local JWT_SECRET; nothing leaves the machine.
 *
 *   1. the assistant opens a QR session for the subject with the most enrolled students;
 *   2. every enrolled student (or --students N) opens the app within --spread seconds (subjects,
 *      attendance, sessions, notifications), then all of them scan the QR code at the same moment
 *      over the connections they already opened. (Opening 900 TCP connections in one instant from
 *      one Mac overflows its listen backlog of 128; real phones connect independently.);
 *   3. the assistant polls the live buffer every 2 s like the web roster does;
 *   4. measures until every accepted scan is a row in MySQL `attendances`.
 *
 * Reports status counts, latency percentiles, time until durable, the MySQL Threads_connected
 * peak and the emulator's counters (cold starts, instances, frozen-with-connection, zombies).
 * Each run creates one new session (next free session number) in the local database.
 *
 * --valkey-crash kills the local Valkey container (SIGKILL, no shutdown snapshot) right after the
 * scan burst, inside the ~2 s write-behind window, then starts it again: what an Aiven Valkey
 * crash or failover does to scans that were accepted but not yet in MySQL.
 *
 *   npm run local:class-burst --workspace=apps/api -- [--students 184] [--subject <id>] [--spread 5] [--valkey-crash]
 */
assertLocalStack("classBurst");

async function main(): Promise<void> {
  const conn = await openLocalConnection();
  const monitor = await openLocalConnection();
  const threads = startThreadSampler(monitor);
  try {
    const { subject, assistant, students } = await loadClass(conn);
    const assistantToken = mint("assistant", assistant);
    const studentTokens = students.map((student) => mint("student", student));
    const before = await emulatorStats();

    // 1. Open the QR session (next free number, so repeated runs never collide on today's occurrence).
    const [numbers] = await conn.query("SELECT COALESCE(MAX(sessionNumber), 0) + 1 AS next FROM sessions WHERE subject_id = ?", [subject.id]);
    const sessionNumber = (numbers as Array<{ next: number }>)[0].next;
    const opened = await call("assistant:generate", assistantToken, "/sessions/generate", {
      method: "POST", body: JSON.stringify({ subjectId: subject.id, sessionNumber }),
    });
    if (!opened?.ok) throw new Error(`generate failed with ${opened?.status ?? "no response"}: ${await opened?.text()}`);
    const { sessionId } = await opened.json() as { sessionId: number };
    const [tokenRows] = await conn.query("SELECT qrToken FROM sessions WHERE id = ?", [sessionId]);
    const qrToken = (tokenRows as Array<{ qrToken: string }>)[0].qrToken;

    // 3. Assistant roster polling for the whole scenario.
    let polling = true;
    const poller = (async () => {
      while (polling) {
        await call("assistant:session-buffer", assistantToken, `/attendance/session-buffer/${sessionId}`);
        await sleep(2_000);
      }
    })();

    // 2. Students open the app within the spread window, then everyone scans at once.
    const spreadMs = Number(option("spread") ?? 5) * 1000;
    const openStarted = performance.now();
    await Promise.all(studentTokens.map(async (token) => {
      await sleep(Math.random() * spreadMs);
      await Promise.all([
        call("student:subjects", token, "/subjects"),
        call("student:attendance/my", token, `/attendance/my?subjectId=${subject.id}`),
        call("student:sessions/student", token, `/sessions/student?subjectId=${subject.id}`),
        call("student:notifications", token, "/notifications"),
      ]);
    }));
    const openMs = performance.now() - openStarted;
    const burstStarted = performance.now();
    await Promise.all(studentTokens.map((token) =>
      call("student:scan", token, "/attendance/scan", { method: "POST", body: JSON.stringify({ sessionId, token: qrToken }) })));
    const burstMs = performance.now() - burstStarted;
    if (argv.includes("--valkey-crash")) {
      execFileSync("docker", ["kill", "--signal", "KILL", "tapiz-mysql-local-valkey-1"], { stdio: "ignore" });
      execFileSync("docker", ["start", "tapiz-mysql-local-valkey-1"], { stdio: "ignore" });
    }

    // 4. Wait until every accepted scan is durable in MySQL.
    const accepted = samples.filter((s) => s.label === "student:scan" && s.status === 200).length;
    const durable = await waitUntilDurable(async () => {
      const [rows] = await conn.query("SELECT COUNT(*) AS n FROM attendances WHERE session_id = ?", [sessionId]);
      return Number((rows as Array<{ n: number }>)[0].n);
    }, accepted, burstStarted);
    polling = false;
    await poller;
    const after = await emulatorStats();

    process.stdout.write(JSON.stringify({
      subject: { id: subject.id, enrolled: subject.enrolled }, students: students.length, sessionId,
      appOpenPhaseMs: Math.round(openMs), burstMs: Math.round(burstMs), acceptedScans: accepted, durableRows: durable.reached,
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
  process.stderr.write(`classBurst failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
