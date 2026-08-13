import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { ContractManifest } from "../src/presentation/contracts/defineContract";
import { UNTESTED_ROUTE_BASELINE } from "./contractCoverageBaseline";

/*
 * Contract-coverage gate.
 *
 * Every route declared in a contract manifest must be exercised by at least one test. The check is
 * "does this operationId appear anywhere in tests/", which is deliberately loose: it cannot tell a
 * thorough test from a token one, and it is not trying to. Its job is to catch the specific failure
 * this repo is prone to — adding a contract and shipping it with no test at all — without dictating
 * how any route is tested.
 *
 * Both sides are discovered from disk rather than listed here, so a new domain is covered the
 * moment its manifest file lands; there is no list to forget to update.
 */

const CONTRACTS_DIR = path.join(import.meta.dirname, "../src/presentation/contracts");
const TESTS_DIR = import.meta.dirname;

/**
 * Routes that intentionally have no contract test, each with the reason it cannot have one.
 * Distinct from the baseline: an exemption is permanent and argued, a baseline entry is debt that
 * should eventually be paid down. Prefer writing the test over adding either.
 */
const EXEMPT: ReadonlyMap<string, string> = new Map([
  // No exemptions today. Format: ["operationId", "why it cannot be tested"].
]);

function isManifest(value: unknown): value is ContractManifest {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { prefix?: unknown; routes?: unknown };
  return typeof candidate.prefix === "string" && Array.isArray(candidate.routes);
}

/** Every `*Contracts.ts` under `contracts/<domain>/`, which is where manifests live by convention. */
async function contractFiles(): Promise<string[]> {
  const entries = await readdir(CONTRACTS_DIR, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const domain = path.join(CONTRACTS_DIR, entry.name);
    for (const file of await readdir(domain)) {
      if (file.endsWith("Contracts.ts")) files.push(path.join(domain, file));
    }
  }
  return files;
}

test("every contract route has at least one test referencing its operationId", async () => {
  const files = await contractFiles();
  assert.ok(files.length > 0, "found no contract files — has the contracts/ layout changed?");

  // operationId -> the manifest file that declares it, so a failure names where to look.
  const declared = new Map<string, string>();
  for (const file of files) {
    // `pathToFileURL`, not the bare path: on Windows an absolute path starts with a drive letter,
    // which the ESM loader reads as an unsupported `d:` protocol.
    const module: Record<string, unknown> = await import(pathToFileURL(file).href);
    for (const exported of Object.values(module)) {
      if (!isManifest(exported)) continue;
      for (const route of exported.routes) {
        declared.set(route.operationId, path.relative(CONTRACTS_DIR, file).replaceAll("\\", "/"));
      }
    }
  }

  assert.ok(declared.size > 0, "found no contract routes — has defineContractRouter changed shape?");

  /*
   * All test sources are concatenated into one haystack rather than searched per file: a route may
   * legitimately be covered from any test file (shared harnesses, cross-domain flows), so the
   * question is only whether it is referenced *somewhere*.
   */
  const testFiles = (await readdir(TESTS_DIR)).filter((f) => f.endsWith(".test.ts"));
  const sources = await Promise.all(
    testFiles.map((f) => readFile(path.join(TESTS_DIR, f), "utf8")),
  );
  const haystack = sources.join("\n");

  const uncovered: string[] = [];
  const newlyCovered: string[] = [];
  for (const [operationId, source] of declared) {
    if (EXEMPT.has(operationId)) continue;
    /*
     * Word-boundary match so `todoList` is not considered covered by a mention of `todoListItems`.
     * operationIds are plain identifiers, so there is nothing to escape.
     */
    const covered = new RegExp(`\\b${operationId}\\b`).test(haystack);
    if (covered) {
      if (UNTESTED_ROUTE_BASELINE.has(operationId)) newlyCovered.push(`  ${operationId}`);
      continue;
    }
    if (UNTESTED_ROUTE_BASELINE.has(operationId)) continue;
    uncovered.push(`  ${operationId}  (declared in ${source})`);
  }

  assert.equal(
    uncovered.length,
    0,
    `${uncovered.length} new contract route(s) have no test referencing their operationId:\n`
      + `${uncovered.sort().join("\n")}\n\n`
      + "Add a test that names the operationId (the suite's convention is to prefix test titles "
      + "with it, e.g. `test(\"todoList: ...\")`). Do not add it to the baseline — that list is for "
      + "routes that predate this gate and may only shrink.",
  );

  /*
   * A baselined route that now has a test must leave the list, otherwise the gate would keep
   * ignoring it and a later regression could silently remove its only test.
   */
  assert.equal(
    newlyCovered.length,
    0,
    `${newlyCovered.length} baselined route(s) now have tests. Delete them from `
      + `tests/contractCoverageBaseline.ts so the gate guards them from now on:\n`
      + newlyCovered.sort().join("\n"),
  );
});
