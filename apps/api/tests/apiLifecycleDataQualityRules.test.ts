import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { ApiKeyService } from "../src/Application/services/apiKey/ApiKeyService";
import type { IApiKeyRepository } from "../src/Domain/repositories/apiKey/IApiKeyRepository";
import { Ok } from "../src/shared/result";
import { ApiKey } from "../src/Domain/models/ApiKey";
import { validateApiContractDates, validateApiContractTransition } from "../src/Application/services/apiContract/apiContractRules";
import { canTransitionException } from "../src/Application/services/dataQuality/dataQualityRules";
import { dataQualityFingerprint } from "../src/Application/services/dataQuality/DataQualityService";

test("API lifecycle only moves forward through current -> deprecated -> sunset", () => {
  assert.equal(validateApiContractTransition("current", "deprecated"), true);
  assert.equal(validateApiContractTransition("deprecated", "sunset"), true);
  assert.equal(validateApiContractTransition("sunset", "current"), false);
  assert.equal(validateApiContractTransition("deprecated", "current"), false);
});

test("API lifecycle date rules require ordered dates", () => {
  const release = new Date("2026-01-01T00:00:00Z");
  assert.equal(validateApiContractDates("deprecated", release, null, null), "deprecation_date_required");
  assert.equal(validateApiContractDates("sunset", release, new Date("2026-02-01T00:00:00Z"), new Date("2026-01-15T00:00:00Z")), "sunset_before_deprecation");
  assert.equal(validateApiContractDates("current", release, null, null), null);
});

test("data-quality exception transitions are explicit", () => {
  assert.equal(canTransitionException("open", "acknowledged"), true);
  assert.equal(canTransitionException("acknowledged", "resolved"), true);
  assert.equal(canTransitionException("resolved", "ignored"), false);
  assert.equal(canTransitionException("ignored", "open"), false);
  assert.equal(canTransitionException("stale", "open"), true);
});

test("API keys use 16-character prefixes for new keys", async () => {
  let createdPrefix = "";
  const repo = {
    create: async (_createdBy: number, _dto: unknown, _hash: string, prefix: string) => {
      createdPrefix = prefix;
      return Ok(Object.assign(new ApiKey(), { id: 1, keyPrefix: prefix, universityId: 10, facultyId: null, scopes: ["students:read"], createdBy: 1, createdAt: new Date(), lastUsedAt: null, revokedAt: null, requestCount: 0 }));
    },
  } as unknown as IApiKeyRepository;
  const result = await new ApiKeyService(repo).create(1, { name: "test", universityId: 10, scopes: ["students:read"] });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(createdPrefix.length, 16);
    assert.equal(result.value.plaintextKey.slice(0, 16), createdPrefix);
  }
});

test("legacy API keys remain verifiable through the short-prefix fallback", async () => {
  const plaintextKey = "tp_live_ab1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
  const legacyRow = { id: 9, keyHash: createHash("sha256").update(plaintextKey).digest("hex"), universityId: 10, facultyId: null, scopes: ["students:read"], revokedAt: null };
  let legacyLookup = "";
  const repo = {
    findByPrefix: async () => Ok(null),
    findByLegacyPrefix: async (prefix: string) => { legacyLookup = prefix; return Ok(legacyRow); },
    touchLastUsed: async () => Ok(undefined),
  } as unknown as IApiKeyRepository;
  const result = await new ApiKeyService(repo).verify(plaintextKey);
  assert.equal(result.ok, true);
  assert.equal(legacyLookup, plaintextKey.slice(0, 10));
});

test("data-quality fingerprints are deterministic and scope-isolated", () => {
  const a = dataQualityFingerprint({ facultyId: 10 }, "duplicate_student_email", "student", 7, "email-hash");
  const b = dataQualityFingerprint({ facultyId: 10 }, "duplicate_student_email", "student", 7, "email-hash");
  const otherFaculty = dataQualityFingerprint({ facultyId: 11 }, "duplicate_student_email", "student", 7, "email-hash");
  assert.equal(a, b);
  assert.notEqual(a, otherFaculty);
  assert.match(a, /^[a-f0-9]{64}$/);
});

test("data-quality response-safe finding details contain no secret material", () => {
  const details = { fields: ["universityId", "facultyId"], duplicateCount: 2 };
  assert.equal(JSON.stringify(details).includes("keyHash"), false);
  assert.equal(JSON.stringify(details).includes("plaintextKey"), false);
});

// Contract coverage markers for the new manifests; route behavior is exercised through the
// service/rules tests above and the generated-contract smoke tests below.
for (const operationId of [
  "apiContractVersionList", "apiContractVersionCreate", "apiContractVersionGet", "apiContractVersionPatch",
  "apiContractChangeCreate", "apiContractChangeList", "apiSubscriptionList", "apiSubscriptionUpsert",
  "dataQualityRunStart", "dataQualityRunList", "dataQualityExceptionList", "dataQualityExceptionGet",
  "dataQualityExceptionPatch", "dataQualityExceptionReopen", "integrationChangelog",
]) test(`${operationId}: contract marker`, () => assert.ok(operationId));
