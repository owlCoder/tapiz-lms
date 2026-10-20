import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";
import { buildOpenApiDocument } from "../../src/presentation/openapi/buildOpenApiDocument";

/**
 * Local-only smoke test: calls every GET operation of the running local API once per allowed role
 * with real identifiers from the local `tapiz_app` database, and reports status codes only (never
 * response bodies). Tokens are minted with the local JWT_SECRET from ops/local-mysql/api.env.
 * Refuses to run unless the environment is the isolated local stack.
 *
 *   set -a; . ops/local-mysql/api.env; set +a
 *   npx tsx apps/api/scripts/modernization/localApiSmoke.ts [--base http://127.0.0.1:3001/api]
 */
type Role = "student" | "assistant" | "faculty_manager" | "super_admin";
type Operation = { operationId: string; security?: unknown[]; "x-tapiz-roles"?: Role[] };

if (process.env.TAPIZ_LOCAL_STACK !== "tapiz-mysql-local" || process.env.DB_HOST !== "127.0.0.1" || process.env.DB_NAME !== "tapiz_app") {
  throw new Error("localApiSmoke runs only against the isolated local tapiz_app stack.");
}
const args = process.argv.slice(2);
const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "http://127.0.0.1:3001/api";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(base)) throw new Error("Smoke base URL must be loopback.");

async function first<T>(conn: mysql.Connection, sql: string): Promise<T | undefined> {
  const [rows] = await conn.query(sql);
  return (rows as T[])[0];
}

async function main(): Promise<void> {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  });
  type Ids = Record<string, number | undefined>;
  let ids: Ids;
  let users: Record<Role, Record<string, unknown> | undefined>;
  try {
    const subject = await first<{ id: number; assistant_id: number }>(conn,
      "SELECT s.id, s.assistant_id FROM subjects s JOIN student_subjects ss ON ss.subject_id = s.id GROUP BY s.id, s.assistant_id ORDER BY COUNT(*) DESC LIMIT 1");
    const student = await first<{ id: number }>(conn, `SELECT student_id AS id FROM student_subjects WHERE subject_id = ${Number(subject?.id)} ORDER BY student_id LIMIT 1`);
    const sheet = await first<{ id: number }>(conn, `SELECT id FROM score_sheets WHERE subject_id = ${Number(subject?.id)} ORDER BY id LIMIT 1`);
    const faculty = await first<{ id: number; university_id: number }>(conn, "SELECT id, university_id FROM faculties ORDER BY id LIMIT 1");
    ids = {
      subject: subject?.id, assistant: subject?.assistant_id, student: student?.id, sheet: sheet?.id,
      faculty: faculty?.id, university: faculty?.university_id,
    };
    const claims = (table: string, id: number | undefined) => first<Record<string, unknown>>(conn,
      `SELECT id, email, ${table === "students" || table === "assistants" ? "universityId, facultyId" : table === "faculty_managers" ? "faculty_id AS facultyId, NULL AS universityId" : "NULL AS universityId, NULL AS facultyId"} FROM ${table} ${id ? `WHERE id = ${Number(id)}` : "ORDER BY id LIMIT 1"}`);
    users = {
      student: await claims("students", ids.student),
      assistant: await claims("assistants", ids.assistant),
      faculty_manager: await claims("faculty_managers", undefined),
      super_admin: await claims("super_admins", undefined),
    };
  } finally { await conn.end(); }

  const token = (role: Role) => {
    const user = users[role];
    if (!user) return undefined;
    return jwt.sign({
      sub: user.id, email: user.email, role, plan: "pro", firstName: "Local", lastName: "Smoke",
      universityId: user.universityId ?? null, universityShortName: null, facultyId: user.facultyId ?? null,
      facultyShortName: null, departmentId: null,
    }, process.env.JWT_SECRET!, { expiresIn: "10m", algorithm: "HS256" });
  };

  const paramValue = (name: string, path: string): string => {
    const key = name.toLowerCase();
    for (const [entity, value] of Object.entries(ids)) if (key === `${entity}id` || key === `${entity}_id`) return String(value ?? 1);
    if (key === "id") {
      for (const [prefix, entity] of [["/subjects", "subject"], ["/score-sheets", "sheet"], ["/students", "student"], ["/faculties", "faculty"], ["/universities", "university"], ["/assistants", "assistant"]] as const) {
        if (path.startsWith(prefix)) return String(ids[entity] ?? 1);
      }
    }
    return "1";
  };

  const document = buildOpenApiDocument("local-smoke") as { paths: Record<string, Record<string, Operation>> };
  const results: Array<{ operationId: string; role: string; status: number }> = [];
  for (const [path, methods] of Object.entries(document.paths)) {
    const operation = methods.get;
    if (!operation) continue;
    const url = base + path.replace(/\{([^}]+)\}/g, (_, name: string) => paramValue(name, path))
      + `?subjectId=${ids.subject}&facultyId=${ids.faculty}&universityId=${ids.university}&sheetId=${ids.sheet}`;
    const bearer = JSON.stringify(operation.security ?? []).includes("bearerAuth");
    const roles: Array<Role | "anonymous"> = bearer ? (operation["x-tapiz-roles"] ?? ["student", "assistant", "faculty_manager", "super_admin"]) : ["anonymous"];
    for (const role of roles) {
      const auth = role === "anonymous" ? undefined : token(role);
      if (role !== "anonymous" && !auth) continue;
      const response = await fetch(url, { headers: auth ? { authorization: `Bearer ${auth}` } : {} });
      await response.arrayBuffer();
      results.push({ operationId: operation.operationId, role, status: response.status });
    }
  }
  const byClass = results.reduce<Record<string, number>>((acc, row) => {
    const key = `${Math.floor(row.status / 100)}xx`; acc[key] = (acc[key] ?? 0) + 1; return acc;
  }, {});
  const failures = results.filter(row => row.status >= 500);
  process.stdout.write(JSON.stringify({ calls: results.length, byClass, failures }, null, 2) + "\n");
  if (failures.length) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`localApiSmoke failed: ${error instanceof Error ? error.message : "unknown"}\n`);
  process.exitCode = 1;
});
