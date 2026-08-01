import test from "node:test";
import assert from "node:assert/strict";

import { MaterialService } from "../src/Application/services/material/MaterialService";
import type { IMaterialBaseService } from "../src/Domain/services/material/IMaterialBaseService";
import type { IMaterialAttachmentService } from "../src/Domain/services/material/IMaterialAttachmentService";
import { ErrCode } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";

test("MaterialService.delete does not touch storage when the caller cannot read the material", async () => {
  let storageDeleteCalled = false;
  let databaseDeleteCalled = false;

  const base = {
    getById: async () => ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN),
    delete: async () => {
      databaseDeleteCalled = true;
      return { ok: true as const, value: undefined };
    },
  } as unknown as IMaterialBaseService;
  const attachment = {
    deleteAllForMaterial: async () => {
      storageDeleteCalled = true;
    },
  } as unknown as IMaterialAttachmentService;

  const result = await new MaterialService(base, attachment).delete(7, 99);

  assert.equal(result.ok, false);
  assert.equal(storageDeleteCalled, false);
  assert.equal(databaseDeleteCalled, false);
});
