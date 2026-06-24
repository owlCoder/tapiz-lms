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

  const filteredDoc: JsonObject = {
    ...doc,
    paths: filteredPaths,
    components: {
      ...(doc.components as JsonObject | undefined),
      schemas: prunedSchemas,
    },
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT_FILE, `${JSON.stringify(filteredDoc, null, 2)}\n`, "utf8");
  console.log(`Android-filtered OpenAPI written to ${OUT_FILE} (${Object.keys(filteredPaths).length} paths, ${reachable.size} schemas)`);
}

main();
