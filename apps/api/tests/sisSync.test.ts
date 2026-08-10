import assert from "node:assert/strict";
import test from "node:test";
import { encryptSisCredentials, decryptSisCredentials } from "../src/Infrastructure/sisSync/credentialVault";
import { CsvSisAdapter } from "../src/Infrastructure/sisSync/adapters/csvSisAdapter";
import { GenericRestSisAdapter } from "../src/Infrastructure/sisSync/adapters/genericRestSisAdapter";
import { normalizeStudent } from "../src/Infrastructure/sisSync/adapters/sisAdapter";
import { sisSyncContractManifest } from "../src/Presentation/contracts/sisSync/sisSyncContracts";

test("SIS credentials round-trip through authenticated encryption", () => {
  const previous = process.env.SIS_SYNC_ENCRYPTION_KEY;
  process.env.SIS_SYNC_ENCRYPTION_KEY = "test-only-sis-key";
  try {
    const encrypted = encryptSisCredentials({ apiKey: "secret-value", username: "sis-user" });
    assert.ok(encrypted);
    assert.equal(encrypted.includes("secret-value"), false);
    assert.deepEqual(decryptSisCredentials(encrypted), { apiKey: "secret-value", username: "sis-user" });
  } finally {
    if (previous === undefined) delete process.env.SIS_SYNC_ENCRYPTION_KEY;
    else process.env.SIS_SYNC_ENCRYPTION_KEY = previous;
  }
});

test("CSV adapter normalizes roster rows and enrollments without sending mail", async () => {
  const csv = [
    "externalId,firstName,lastName,email,smer,indexNumber,enrollmentYear,grupa,enrollments",
    "sis-1,Ana,Anic,ana@example.edu,PR,12,2026,3,subject-1;subject-2",
  ].join("\n");
  const page = await new CsvSisAdapter(csv).fetch();
  assert.equal(page.students.length, 1);
  assert.deepEqual(page.students[0], { externalId: "sis-1", firstName: "Ana", lastName: "Anic", email: "ana@example.edu", smer: "PR", indexNumber: 12, enrollmentYear: 2026, grupa: 3, active: true, enrollments: [{ externalId: "subject-1", subjectExternalId: "subject-1" }, { externalId: "subject-2", subjectExternalId: "subject-2" }] });
});

test("normalizer accepts provider field mappings and rejects incomplete records", () => {
  const value = normalizeStudent({ sid: "42", given: "Milan", family: "Ilic", mail: "milan@example.edu", program: "PR", number: "7", year: "2026" }, { externalId: "sid", firstName: "given", lastName: "family", email: "mail", smer: "program", indexNumber: "number", enrollmentYear: "year" });
  assert.equal(value?.externalId, "42");
  assert.equal(normalizeStudent({ id: "missing-fields" }), null);
});

test("Generic REST adapter preserves incremental cursor and sends bearer credentials", async () => {
  const previous = globalThis.fetch;
  process.env.SIS_SYNC_ALLOW_HTTP = "true";
  let requested = "";
  globalThis.fetch = (async (input, init) => {
    requested = `${String(input)} ${String((init?.headers as Record<string, string>)?.authorization)}`;
    return new Response(JSON.stringify({ nextCursor: "cursor-2", students: [{ id: "sis-2", firstName: "Iva", lastName: "Ivic", email: "iva@example.edu", smer: "PR", indexNumber: 8, enrollmentYear: 2026 }] }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  try {
    const page = await new GenericRestSisAdapter("http://sis.example.test", "/students", { apiKey: "token" }).fetch("cursor-1");
    assert.equal(page.cursor, "cursor-2");
    assert.match(requested, /updatedSince=cursor-1/);
    assert.match(requested, /Bearer token/);
  } finally {
    globalThis.fetch = previous;
    delete process.env.SIS_SYNC_ALLOW_HTTP;
  }
});

test("SIS contract operation ids and paths are unique", () => {
  const ids = sisSyncContractManifest.routes.map((route) => route.operationId);
  const paths = sisSyncContractManifest.routes.map((route) => `${route.method} ${route.path}`);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes("post /connectors/:id/run"));
  assert.ok(paths.includes("post /connectors/:id/conflicts/:conflictId/resolve"));
});

test("sisConnectorList: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorList")));
test("sisConnectorCreate: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorCreate")));
test("sisConnectorGet: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorGet")));
test("sisConnectorPatch: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorPatch")));
test("sisConnectorDelete: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorDelete")));
test("sisConnectorTest: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorTest")));
test("sisConnectorPreview: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorPreview")));
test("sisConnectorRun: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConnectorRun")));
test("sisMappingList: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisMappingList")));
test("sisMappingUpsert: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisMappingUpsert")));
test("sisRunList: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisRunList")));
test("sisRunGet: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisRunGet")));
test("sisConflictList: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConflictList")));
test("sisConflictResolve: contract is registered", () => assert.ok(sisSyncContractManifest.routes.some((route) => route.operationId === "sisConflictResolve")));
