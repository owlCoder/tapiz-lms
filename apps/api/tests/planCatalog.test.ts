import { test } from "node:test";
import assert from "node:assert/strict";

import { hasPlanFeature, PLAN_LIMITS, toPublicPlanCatalog } from "../src/Domain/plan/planCatalog";

test("plan catalog matches enterprise license plan boundaries", () => {
  assert.equal(PLAN_LIMITS.starter.maxSubjects, 2);
  assert.equal(hasPlanFeature("starter", "materials"), true);
  assert.equal(hasPlanFeature("starter", "posts"), true);
  assert.equal(hasPlanFeature("starter", "analytics"), false);

  // Pro is capped (not unlimited) — hosting costs scale with subjects; only
  // institution is uncapped. See PLAN_LIMITS.pro's comment in planCatalog.ts.
  assert.equal(PLAN_LIMITS.pro.maxSubjects, 10);
  assert.equal(hasPlanFeature("pro", "csv_export"), false);
  assert.equal(hasPlanFeature("pro", "analytics"), false);
  assert.equal(hasPlanFeature("pro", "forms"), false);
  assert.equal(hasPlanFeature("pro", "documents"), false);
  assert.equal(hasPlanFeature("pro", "absence_reports"), false);

  assert.equal(Number.isFinite(PLAN_LIMITS.institution.maxSubjects), false);
  assert.deepEqual(PLAN_LIMITS.institution.features, ["*"]);
});

test("public plan catalog serializes unlimited subject counts as null, finite counts as-is", () => {
  const catalog = toPublicPlanCatalog();

  assert.equal(catalog.starter.maxSubjects, 2);
  assert.equal(catalog.pro.maxSubjects, 10);
  assert.equal(catalog.institution.maxSubjects, null);
});
