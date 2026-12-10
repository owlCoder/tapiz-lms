/**
 * Calls every registered API route with every role against a throwaway, demo-seeded TiDB, so
 * that SQL the engine rejects shows up in its server log. Run it through `../tidbCheck.sh`.
 *
 * Most responses are 4xx and that is fine: the goal is to reach the database, not to assert
 * behaviour. Bodies and queries are synthesized from the OpenAPI document.
 */
import { writeFileSync } from "node:fs";
import jwt from "jsonwebtoken";

if (process.env.DB_HOST !== "127.0.0.1" || process.env.DB_PORT !== "34000"
  || process.env.DB_NAME !== "tapiz_runtime_test" || process.env.DATABASE_URL) {
  throw new Error("The route sweep only runs against the throwaway databases of scripts/local/tidbCheck.sh.");
}

type Schema = Record<string, any>;

async function main(): Promise<void> {
  const { app } = await import("../../../src/app");
  const { db, closeDb } = await import("../../../src/Infrastructure/db");
  const { planDefinitions } = await import("../../../src/Infrastructure/db/schema");
  const { FEATURE_KEYS, PLAN_TYPES } = await import("../../../src/Domain/types");
  const { buildOpenApiDocument } = await import("../../../src/presentation/openapi/buildOpenApiDocument");

  for (const name of PLAN_TYPES) {
    await db.insert(planDefinitions).values({ name, label: name, features: [...FEATURE_KEYS] })
      .onDuplicateKeyUpdate({ set: { features: [...FEATURE_KEYS] } });
  }

  const doc = buildOpenApiDocument("tidb-check", "http://localhost/api") as unknown as Schema;
  const token = (role: string) => jwt.sign(
    { sub: 1, role, universityId: 1, facultyId: 1, plan: PLAN_TYPES.at(-1), email: "sweep@demo.tapiz.local", firstName: "Sweep", lastName: "Sweep" },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" },
  );
  const callers = [
    ...["assistant", "student", "faculty_manager", "super_admin"].map((role) => ({ name: role, auth: `Bearer ${token(role)}` })),
    { name: "cron", auth: `Bearer ${process.env.CRON_SECRET}` },
  ];

  const resolve = (schema: Schema | undefined): Schema =>
    schema?.$ref ? resolve(doc.components.schemas[schema.$ref.split("/").pop()]) : schema ?? {};

  /** `full` also fills optional fields, which is what reaches the filter and sort SQL. */
  const sample = (raw: Schema | undefined, full: boolean, key = "", depth = 0): unknown => {
    const s = resolve(raw);
    if (s.const !== undefined) return s.const;
    if (s.enum) return s.enum[0];
    if (s.anyOf ?? s.oneOf) return sample((s.anyOf ?? s.oneOf).find((o: Schema) => o.type !== "null"), full, key, depth);
    if (s.allOf) return Object.assign({}, ...s.allOf.map((o: Schema) => sample(o, full, key, depth)));
    const type = Array.isArray(s.type) ? s.type.find((t: string) => t !== "null") : s.type;
    if (type === "integer" || type === "number") return Math.max(1, s.minimum ?? 1);
    if (type === "boolean") return true;
    if (type === "array") return depth > 4 ? [] : [sample(s.items, full, key, depth + 1)];
    if (type === "object" || s.properties) {
      const entries = Object.entries<Schema>(s.properties ?? {})
        .filter(([name]) => full || (s.required ?? []).includes(name))
        .map(([name, value]) => [name, sample(value, full, name, depth + 1)]);
      return Object.fromEntries(entries);
    }
    if (s.format === "email" || /email/i.test(key)) return "sweep@demo.tapiz.local";
    if (s.format === "uuid") return "00000000-0000-4000-8000-000000000001";
    if (s.format === "date-time" || /At$/.test(key)) return "2026-10-01T10:00:00.000Z";
    if (s.format === "date" || /date/i.test(key)) return "2026-10-01";
    if (s.format === "uri" || /url/i.test(key)) return "https://127.0.0.1:9/x";
    if (/year/i.test(key)) return "2026/2027";
    if (/Id$|^id$/.test(key)) return "1";
    return "ana".padEnd(s.minLength ?? 0, "a").slice(0, s.maxLength ?? 200);
  };

  const operations = new Map<string, Schema>();
  for (const [path, item] of Object.entries<Schema>(doc.paths)) {
    for (const [method, op] of Object.entries<Schema>(item)) {
      operations.set(`${method.toUpperCase()} /api${path.replace(/\{(\w+)\}/g, ":$1")}`, op);
    }
  }

  const routes = [...new Set(app.routes.filter((r) => r.method !== "ALL").map((r) => `${r.method} ${r.path}`))]
    .filter((route) => !route.includes("*"));
  // Create twice (some rows depend on others), then read what exists, change it, read again and
  // only then delete.
  const phases = ["POST", "POST", "GET", "PUT", "PATCH", "GET", "DELETE"];
  const outcomes: string[] = [];

  const reached = new Set<string>();
  const serverErrors = new Set<string>();
  let requests = 0;

  for (const [phase, route] of phases.flatMap((wanted, i) => routes.filter((r) => r.startsWith(`${wanted} `)).map((r) => [i, r] as const))) {
    const [method, pattern] = route.split(" ");
    const op = operations.get(route);
    for (const full of [false, true]) {
      const params: Schema[] = op?.parameters ?? [];
      const path = pattern.replace(/:(\w+)(\{[^}]*\})?\??/g, (_, name) =>
        encodeURIComponent(String(sample(params.find((p) => p.in === "path" && p.name === name)?.schema, full, /id$/i.test(name) ? "id" : name))));
      const query = new URLSearchParams(params
        .filter((p) => p.in === "query" && (full || p.required))
        .map((p) => [p.name, String(sample(p.schema, full, p.name))]));
      const bodySchema = op?.requestBody?.content?.["application/json"]?.schema;
      const body = method === "GET" ? undefined : JSON.stringify(bodySchema ? sample(bodySchema, full) : {});

      for (const caller of callers) {
        requests += 1;
        const request = app.request(`http://localhost${path}${query.size ? `?${query}` : ""}`, {
          method,
          body,
          headers: {
            authorization: caller.auth,
            "content-type": "application/json",
            "x-forwarded-for": `10.${requests % 250}.${Math.floor(requests / 250) % 250}.1`,
          },
        });
        const [status, text] = await Promise.race([
          Promise.resolve(request).then(async (r) => [r.status, method === "GET" ? await r.text() : ""] as const),
          new Promise<readonly [number, string]>((done) => setTimeout(() => done([599, ""]), 15_000).unref()),
        ]);
        outcomes.push(JSON.stringify({ key: `${phase} ${route} [${caller.name}]${full ? " full" : ""}`, status, text }));
        if (status < 300) reached.add(route);
        if (status >= 500) serverErrors.add(`${status} ${route} [${caller.name}]`);
      }
    }
  }

  console.log(`SWEEP routes=${routes.length} requests=${requests} routesWith2xx=${reached.size}`);
  for (const line of [...serverErrors].sort()) console.log(`SWEEP ${line}`);
  for (const route of routes) if (!reached.has(route)) console.log(`NO2XX ${route}`);
  if (process.env.SWEEP_OUT) writeFileSync(process.env.SWEEP_OUT, outcomes.join("\n"));
  await closeDb();
  process.exit(0);
}

void main();
