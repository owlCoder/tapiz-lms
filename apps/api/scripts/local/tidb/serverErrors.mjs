/**
 * Reads a TiDB server log on stdin and lists the statements it rejected. Exits 1 when any of
 * them failed for something other than the synthetic data of `../tidbCheck.sh`.
 */
import { createInterface } from "node:readline";

// The sweep sends made-up ids and values, so these are expected.
const BAD_TEST_DATA = /duplicate entry|foreign key constraint|data too long|out of range|data truncated|incorrect .{0,40}value|check constraint/i;
const CANARY = "tidbcheck_canary";

const rejected = new Map();
let canarySeen = false;

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.includes("command dispatched failed") || !line.includes("user:tapiz_runtime_test")) continue;
  if (line.includes(CANARY)) {
    canarySeen = true;
    continue;
  }
  const error = (/\[err="((?:[^"\\]|\\.)*)/.exec(line)?.[1] ?? line).split("\\n")[0].slice(0, 220);
  if (BAD_TEST_DATA.test(error)) continue;
  const statement = /\[sql="((?:[^"\\]|\\.)*)"/.exec(line)?.[1] ?? /\[sql=([^\]]*)/.exec(line)?.[1] ?? "?";
  if (statement === "select $$") continue; // the mysql client probes the server with this
  const key = error.replace(/\d+/g, "N");
  const found = rejected.get(key) ?? { error, statement: statement.slice(0, 400), count: 0 };
  found.count += 1;
  rejected.set(key, found);
}

if (!canarySeen) {
  console.error("The TiDB log did not contain the canary statement, so errors cannot be detected.");
  process.exit(1);
}
for (const { error, statement, count } of rejected.values()) console.log(`x${count} ${error}\n    ${statement}`);
console.log(`${rejected.size} kind(s) of rejected statement.`);
process.exit(rejected.size > 0 ? 1 : 0);
