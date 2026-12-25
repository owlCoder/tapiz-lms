import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

/*
 * The API compiles to CommonJS and the serverless host does not allow require()
 * of an ES module, although a local Node 24 does. An ESM-only dependency would
 * therefore pass every local check and still stop production from starting.
 */
test("every runtime dependency can be loaded with require()", () => {
  const root = path.resolve(__dirname, "..");
  const { dependencies } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { dependencies: Record<string, string> };
  const script = `
    const failed = [];
    for (const name of ${JSON.stringify(Object.keys(dependencies))}) {
      try { require(name); } catch (error) { if (error.code === "ERR_REQUIRE_ESM") failed.push(name); }
    }
    process.stdout.write(JSON.stringify(failed));
    process.exit(0);
  `;
  const output = execFileSync(process.execPath, ["--no-experimental-require-module", "-e", script], { cwd: root, encoding: "utf8", timeout: 60_000 });
  assert.deepEqual(JSON.parse(output), []);
});
