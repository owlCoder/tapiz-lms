import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";

/**
 * Shared plumbing for the local load scenarios (classBurst.ts, quizBurst.ts): guarded local
 * MySQL access, tokens minted with the local JWT_SECRET for real identities from `tapiz_app`,
 * timed HTTP calls, the MySQL Threads_connected sampler and the emulator counters.
 */
export type Role = "student" | "assistant";
export type Sample = { label: string; status: number; ms: number; waitMs: number };
export type LocalUser = { id: number; email: string; universityId: number | null; facultyId: number | null };
export type ClassRoster = {
  subject: { id: number; assistantId: number; enrolled: number };
  assistant: LocalUser;
  students: LocalUser[];
};

export function assertLocalStack(script: string): void {
  if (process.env.TAPIZ_LOCAL_STACK !== "tapiz-mysql-local" || process.env.DB_HOST !== "127.0.0.1" || process.env.DB_NAME !== "tapiz_app") {
    throw new Error(`${script} runs only against the isolated local tapiz_app stack.`);
  }
}

export const argv = process.argv.slice(2);
export const option = (name: string): string | undefined => {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 ? argv[index + 1] : undefined;
};
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const base = option("base") ?? "http://127.0.0.1:3001";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) throw new Error("Base URL must be loopback.");

export const samples: Sample[] = [];
export const clientErrors: Record<string, number> = {};

/** Status 0 = the request never got an HTTP answer (client socket error), reported separately. */
export async function call(label: string, token: string, path: string, init: RequestInit = {}): Promise<Response | null> {
  const started = performance.now();
  try {
    const response = await fetch(`${base}/api${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers ?? {}) },
    });
    await response.clone().arrayBuffer();
    samples.push({ label, status: response.status, ms: performance.now() - started, waitMs: Number(response.headers.get("x-emu-wait-ms") ?? 0) });
    return response;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code ?? String(error);
    clientErrors[cause] = (clientErrors[cause] ?? 0) + 1;
    samples.push({ label, status: 0, ms: performance.now() - started, waitMs: 0 });
    return null;
  }
}

export function openLocalConnection(): Promise<mysql.Connection> {
  return mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  });
}

/** The subject with the most enrolled students (or --subject), its assistant and up to --students students. */
export async function loadClass(conn: mysql.Connection): Promise<ClassRoster> {
  const requestedSubject = option("subject");
  const [subjects] = await conn.query(
    `SELECT s.id, s.assistant_id AS assistantId, COUNT(*) AS enrolled FROM subjects s
     JOIN student_subjects ss ON ss.subject_id = s.id
     ${requestedSubject ? "WHERE s.id = ?" : ""}
     GROUP BY s.id, s.assistant_id ORDER BY enrolled DESC LIMIT 1`, requestedSubject ? [Number(requestedSubject)] : []);
  const subject = (subjects as ClassRoster["subject"][])[0];
  if (!subject) throw new Error("No subject with enrolled students in tapiz_app.");
  const [studentRows] = await conn.query(
    `SELECT st.id, st.email, st.universityId, st.facultyId FROM student_subjects ss JOIN students st ON st.id = ss.student_id
     WHERE ss.subject_id = ? ORDER BY st.id LIMIT ?`, [subject.id, Number(option("students") ?? subject.enrolled)]);
  const [assistantRows] = await conn.query("SELECT id, email, universityId, facultyId FROM assistants WHERE id = ?", [subject.assistantId]);
  return { subject, assistant: (assistantRows as LocalUser[])[0], students: studentRows as LocalUser[] };
}

export function mint(role: Role, user: LocalUser): string {
  return jwt.sign({
    sub: user.id, email: user.email, role, plan: "pro", firstName: "Local", lastName: "Burst",
    universityId: user.universityId ?? null, universityShortName: null, facultyId: user.facultyId ?? null,
    facultyShortName: null, departmentId: null,
  }, process.env.JWT_SECRET!, { expiresIn: "30m", algorithm: "HS256" });
}

/** Samples SHOW GLOBAL STATUS Threads_connected every 100 ms on its own connection. */
export function startThreadSampler(monitor: mysql.Connection): { stop: () => Promise<number> } {
  let peak = 0;
  let running = true;
  const loop = (async () => {
    while (running) {
      const [rows] = await monitor.query("SHOW GLOBAL STATUS WHERE Variable_name = 'Threads_connected'");
      peak = Math.max(peak, Number((rows as Array<{ Value: string }>)[0].Value));
      await sleep(100);
    }
  })();
  return { stop: async () => { running = false; await loop.catch(() => {}); return peak; } };
}

export async function emulatorStats(): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(`${base}/__emu/stats`);
    return response.ok ? await response.json() as Record<string, unknown> : null;
  } catch { return null; }
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]);
}

/** Per-label status counts and latency percentiles; waitP95 is time spent waiting for an instance. */
export function summarizeSamples() {
  const byLabel = new Map<string, Sample[]>();
  for (const sample of samples) byLabel.set(sample.label, [...(byLabel.get(sample.label) ?? []), sample]);
  return [...byLabel].map(([label, rows]) => ({
    label, calls: rows.length,
    statuses: rows.reduce<Record<number, number>>((acc, row) => { acc[row.status] = (acc[row.status] ?? 0) + 1; return acc; }, {}),
    p50: percentile(rows.map((r) => r.ms), 50), p95: percentile(rows.map((r) => r.ms), 95), max: percentile(rows.map((r) => r.ms), 100),
    waitP95: percentile(rows.map((r) => r.waitMs), 95),
  }));
}

export function emulatorReport(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  if (!before || !after) return "emulator stats unavailable (not running behind vercelEmulator?)";
  const delta = (key: string) => Number(after[key]) - Number(before[key]);
  return {
    coldStarts: delta("coldStarts"), instancesPeak: after.instancesPeak, bootMsAvg: after.bootMsAvg, bootMsMax: after.bootMsMax,
    queuedPeak: after.queuedPeak, dbConnectionsOpenPeak: after.dbConnectionsOpenPeak,
    frozeWithDbConnection: delta("frozeWithDbConnection"), zombieDbConnectionsOpen: after.zombieDbConnectionsOpen,
    timeouts504: delta("timeouts504"), failed5xx: delta("failed5xx"),
  };
}

/** Waits up to `timeoutMs` until `count()` reaches `target`; returns the elapsed ms or -1. */
export async function waitUntilDurable(count: () => Promise<number>, target: number, since: number, timeoutMs = 90_000): Promise<{ reached: number; ms: number }> {
  const deadline = performance.now() + timeoutMs;
  let reached = 0;
  while (performance.now() < deadline) {
    reached = await count();
    if (reached >= target) return { reached, ms: Math.round(performance.now() - since) };
    await sleep(250);
  }
  return { reached, ms: -1 };
}

export const hasFailures = () => samples.some((s) => s.status >= 500 || s.status === 0);
