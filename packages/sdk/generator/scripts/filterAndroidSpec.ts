import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type JsonObject = Record<string, unknown>;

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const SOURCE = path.join(ROOT, "apps", "api", "openapi", "openapi.json");
const OUT_DIR = path.join(import.meta.dirname, "..", "generated");
const OUT_FILE = path.join(OUT_DIR, "openapi.android.json");

function collectRefs(node: unknown, refs: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) collectRefs(item, refs);
    return;
  }
  if (node && typeof node === "object") {
    const obj = node as JsonObject;
    const ref = obj["$ref"];
    if (typeof ref === "string" && ref.startsWith("#/components/schemas/")) {
      refs.add(ref.slice("#/components/schemas/".length));
    }
    for (const value of Object.values(obj)) collectRefs(value, refs);
  }
}

/**
 * The API emits JSON numbers for PostgreSQL bigint-backed byte and money values.
 * OpenAPI's inline schemas currently expose those as plain `integer`, which makes
 * the Kotlin generator choose `Int` and can overflow/throw while decoding a valid
 * `maxStorageBytes` or invoice `*Minor` value. Mark only the known wide numeric
 * wire fields as int64; IDs, counts and durations intentionally remain Int.
 */
function markWideNumericFields(node: unknown): void {
  if (Array.isArray(node)) {
    for (const item of node) markWideNumericFields(item);
    return;
  }
  if (!node || typeof node !== "object") return;

  const obj = node as JsonObject;
  const properties = obj["properties"];
  if (properties && typeof properties === "object" && !Array.isArray(properties)) {
    for (const [name, schema] of Object.entries(properties as JsonObject)) {
      if (
        schema &&
        typeof schema === "object" &&
        !Array.isArray(schema) &&
        (schema as JsonObject)["type"] === "integer" &&
        (name.includes("Bytes") || name.endsWith("Minor"))
      ) {
        (schema as JsonObject)["format"] = "int64";
      }
      markWideNumericFields(schema);
    }
  }

  for (const [key, value] of Object.entries(obj)) {
    if (key !== "properties") markWideNumericFields(value);
  }
}

function main(): void {
  const doc = JSON.parse(readFileSync(SOURCE, "utf8")) as JsonObject;
  const paths = (doc.paths as Record<string, Record<string, JsonObject>>) ?? {};

  const filteredPaths: Record<string, Record<string, JsonObject>> = {};

  for (const [pathKey, operations] of Object.entries(paths)) {
    const filteredOps: Record<string, JsonObject> = {};

    for (const [method, operation] of Object.entries(operations)) {
      const clients = (operation["x-tapiz-clients"] as string[] | undefined) ?? [];
      if (clients.includes("android")) filteredOps[method] = operation;
    }

    if (Object.keys(filteredOps).length > 0) filteredPaths[pathKey] = filteredOps;
  }

  markWideNumericFields(filteredPaths);

  // Transitive $ref graph pruning: only keep schemas reachable from the kept paths.
  const allSchemas = ((doc.components as JsonObject | undefined)?.schemas as Record<string, JsonObject> | undefined) ?? {};
  const reachable = new Set<string>();
  const frontier = new Set<string>();
  collectRefs(filteredPaths, frontier);

  while (frontier.size > 0) {
    const [name] = frontier;
    frontier.delete(name);
    if (reachable.has(name)) continue;
    reachable.add(name);
    const schema = allSchemas[name];
    if (!schema) continue;
    const nested = new Set<string>();
    collectRefs(schema, nested);
    for (const n of nested) if (!reachable.has(n)) frontier.add(n);
  }

  const prunedSchemas: Record<string, JsonObject> = {};
  for (const name of reachable) {
    if (allSchemas[name]) prunedSchemas[name] = allSchemas[name];
  }

  // Prune security schemes the same way we prune schemas: keep only what the kept
  // operations actually reference. This is not just tidiness — the source doc declares
  // two `type: http, scheme: bearer` schemes (`bearerAuth` and `apiKeyAuth`), and the
  // Kotlin generator emits its bearer block once *per matching scheme*, producing an
  // ApiClient.kt with duplicate `HttpBearerAuth` imports, a duplicate bearer constructor
  // and a duplicate `setBearerToken` — 9 compile errors that break the whole app build.
  // Android operations only ever use `bearerAuth` (`basicAuth`/`apiKeyAuth` are
  // machine-to-machine/web concerns), so dropping the unreferenced ones removes the
  // collision at the source. Hand-patching the generated file instead regresses on the
  // next regen — that already happened once (commit 005516c6d).
  const allSecuritySchemes =
    ((doc.components as JsonObject | undefined)?.securitySchemes as Record<string, JsonObject> | undefined) ?? {};
  const usedSecuritySchemes = new Set<string>();
  for (const operations of Object.values(filteredPaths)) {
    for (const operation of Object.values(operations)) {
      for (const requirement of (operation.security as JsonObject[] | undefined) ?? []) {
        for (const name of Object.keys(requirement)) usedSecuritySchemes.add(name);
      }
    }
  }
  for (const requirement of (doc.security as JsonObject[] | undefined) ?? []) {
    for (const name of Object.keys(requirement)) usedSecuritySchemes.add(name);
  }

  const prunedSecuritySchemes: Record<string, JsonObject> = {};
  for (const name of usedSecuritySchemes) {
    if (allSecuritySchemes[name]) prunedSecuritySchemes[name] = allSecuritySchemes[name];
  }

  const bearerSchemeCount = Object.values(prunedSecuritySchemes).filter(
    (scheme) => scheme.type === "http" && scheme.scheme === "bearer",
  ).length;
  if (bearerSchemeCount > 1) {
    throw new Error(
      `Android spec keeps ${bearerSchemeCount} HTTP bearer security schemes ` +
        `(${Object.keys(prunedSecuritySchemes).join(", ")}). The Kotlin generator emits duplicate ` +
        `imports/constructors/methods in ApiClient.kt for each one, which does not compile. ` +
        `Collapse them to a single bearer scheme before regenerating.`,
    );
  }

  const filteredDoc: JsonObject = {
    ...doc,
    paths: filteredPaths,
    components: {
      ...(doc.components as JsonObject | undefined),
      schemas: prunedSchemas,
      securitySchemes: prunedSecuritySchemes,
    },
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT_FILE, `${JSON.stringify(filteredDoc, null, 2)}\n`, "utf8");
  console.log(`Android-filtered OpenAPI written to ${OUT_FILE} (${Object.keys(filteredPaths).length} paths, ${reachable.size} schemas)`);
}

main();
