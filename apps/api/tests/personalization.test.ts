import { test } from "node:test";
import assert from "node:assert/strict";
import { PersonalizationService } from "../src/Application/services/personalization/PersonalizationService";
import { updatePersonalizationBodySchema } from "../src/presentation/schemas/personalization/personalizationSchemas";
import type { Personalization, PersonalizationUpdate } from "../src/Domain/models/Personalization";

const owner = { userId: 7, role: "student" as const };
const EMPTY: Personalization = { pinnedPages: null, homeLayout: null };

function makeService() {
  const writes: PersonalizationUpdate[] = [];
  const repo = {
    find: async () => ({ ok: true as const, value: EMPTY }),
    update: async (_owner: typeof owner, update: PersonalizationUpdate) => {
      writes.push(update);
      return { ok: true as const, value: { ...EMPTY, ...update } };
    },
  };
  return { service: new PersonalizationService(repo), writes };
}

test("repeated pins are stored once, in their first position", async () => {
  const { service, writes } = makeService();
  await service.update(owner, { pinnedPages: ["/a", "/b", "/a"] });
  assert.deepEqual(writes, [{ pinnedPages: ["/a", "/b"] }]);
});

test("an omitted field is left alone and null resets it", async () => {
  const { service, writes } = makeService();
  await service.update(owner, { homeLayout: null });
  assert.deepEqual(writes, [{ homeLayout: null }]);
});

test("an empty update reads instead of writing", async () => {
  const { service, writes } = makeService();
  const result = await service.update(owner, {});
  assert.deepEqual(result, { ok: true, value: EMPTY });
  assert.equal(writes.length, 0);
});

test("the body rejects more pins than the menu shows and malformed layouts", () => {
  assert.equal(updatePersonalizationBodySchema.safeParse({ pinnedPages: ["/1", "/2", "/3", "/4", "/5", "/6", "/7"] }).success, false);
  assert.equal(updatePersonalizationBodySchema.safeParse({ homeLayout: { order: [], hidden: [] } }).success, false);
  assert.equal(updatePersonalizationBodySchema.safeParse({ homeLayout: { order: ["a"], hidden: [], shortcuts: null } }).success, true);
});
