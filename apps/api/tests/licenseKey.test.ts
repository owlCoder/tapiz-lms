import test from "node:test";
import assert from "node:assert/strict";
import { isValidLicenseKeyFormat } from "../src/Domain/utils/licenseKey";

test("license key format rejects malformed keys", () => {
  assert.equal(isValidLicenseKeyFormat("TPZ-0000-1111-OOOO-IIII-AAAA"), false);
  assert.equal(isValidLicenseKeyFormat("bad"), false);
});
