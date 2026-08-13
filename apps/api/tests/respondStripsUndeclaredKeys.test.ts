import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { Hono } from "hono";
import { respond } from "../src/presentation/contracts/respond";
import type { RouteContract } from "../src/presentation/contracts/defineContract";

/**
 * `respond()` must send the payload its contract describes — nothing more.
 *
 * WHY THIS IS ITS OWN FILE: validating a payload and sending a payload are two different acts, and
 * for a long time this function did the first and skipped the second. `schema.safeParse()` returns a
 * stripped copy, but the original object was the thing written to the wire, so a closed response
 * schema was documentation rather than a boundary. Any handler that passed a whole model through —
 * the normal way to write one — shipped every column on it.
 *
 * That is not hypothetical: `facultyId` was added to the assistant column set for an authorization
 * check and reached every caller of every subject endpoint, even though no contract mentioned it
 * (commit db6c48a8e). Contract tests could not catch it, because a payload with EXTRA keys still
 * satisfies its schema — the leak is invisible from the validation side and only shows up here.
 *
 * The three tests below pin the whole rule: undeclared keys are dropped at every depth, and the two
 * schema forms that legitimately carry keys the schema cannot name are left alone.
 */

function contractFor(schema: z.ZodTypeAny): RouteContract {
  return {
    operationId: "respondStripProbe",
    method: "get",
    path: "/probe",
    responses: { 200: { json: schema } },
  } as unknown as RouteContract;
}

async function bodyOf(schema: z.ZodTypeAny, payload: unknown): Promise<Record<string, unknown>> {
  const contract = contractFor(schema);
  const app = new Hono();
  app.get("/probe", (c) => respond(c, contract, 200, payload as never));
  return (await app.request("/probe")).json() as Promise<Record<string, unknown>>;
}

test("respond: a key the response schema does not declare never reaches the client", async () => {
  // The realistic shape of the bug: a handler hands over a domain model, and the model grew a
  // column that the contract was never updated to expose.
  const body = await bodyOf(
    z.object({ id: z.number(), name: z.string() }),
    { id: 7, name: "Baze podataka", facultyId: 42, passwordHash: "$2b$10$notforyou" },
  );

  assert.deepEqual(body, { id: 7, name: "Baze podataka" });
  assert.ok(!("facultyId" in body), "an internal id used for authorization must not ship");
  assert.ok(!("passwordHash" in body), "a secret carried on the model must not ship");
});

test("respond: stripping reaches nested objects and array elements, not just the top level", async () => {
  // A top-level-only strip would be worse than none: it reads as safe while every embedded row
  // still carries whatever the query selected.
  const body = await bodyOf(
    z.object({
      subject: z.object({ id: z.number() }),
      students: z.array(z.object({ id: z.number(), firstName: z.string() })),
    }),
    {
      subject: { id: 1, enrollCode: "ABC1234" },
      students: [
        { id: 10, firstName: "Ana", email: "ana@example.com", passwordHash: "$2b$10$x" },
        { id: 11, firstName: "Marko", email: "marko@example.com", passwordHash: "$2b$10$y" },
      ],
      totalCount: 2,
    },
  );

  assert.deepEqual(body, {
    subject: { id: 1 },
    students: [{ id: 10, firstName: "Ana" }, { id: 11, firstName: "Marko" }],
  });
});

test("respond: passthrough and record schemas still carry keys the schema cannot name", async () => {
  // The counter-case that keeps the fix from becoming a regression of its own. Both forms declare
  // "keys I cannot enumerate are part of this response", so parsing must leave them intact — if
  // this ever fails, the strip has started eating legitimate dynamic payloads.
  const passthrough = await bodyOf(
    z.object({ id: z.number() }).passthrough(),
    { id: 1, vendorSpecific: "kept", nested: { a: 1 } },
  );
  assert.deepEqual(passthrough, { id: 1, vendorSpecific: "kept", nested: { a: 1 } });

  const record = await bodyOf(
    z.object({ counts: z.record(z.string(), z.number()) }),
    { counts: { "2026-07-01": 3, "2026-07-02": 5 } },
  );
  assert.deepEqual(record, { counts: { "2026-07-01": 3, "2026-07-02": 5 } });
});
