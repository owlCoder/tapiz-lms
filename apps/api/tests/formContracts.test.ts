import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IFormService } from "../src/Domain/services/form/IFormService";
import type { IFormStudentService } from "../src/Domain/services/form/IFormStudentService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// requireFeature("forms") reads `c.get("planDefinitionService")`. Stub a middleware that
// injects a fake service granting the "forms" feature for every plan, mirroring how other
// contract tests (e.g. notificationContracts.test.ts's plan-gated send route) stub plan gating.
function fakePlanDefinitionMiddleware(featuresGranted: string[] = ["forms"]) {
  return async (c: { set: (key: string, value: unknown) => void }, next: () => Promise<void>) => {
    c.set("planDefinitionService", {
      getPlanByName: async () => ({ ok: true, value: { features: featuresGranted } }),
    });
    await next();
  };
}

async function buildApp(
  formService: Partial<IFormService>,
  formStudentService: Partial<IFormStudentService> = {},
  options: { featuresGranted?: string[] } = {},
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createFormRouter } = await import("../src/presentation/routes/form/formRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", fakePlanDefinitionMiddleware(options.featuresGranted ?? ["forms"]));
  app.route("/forms", createFormRouter(formService as IFormService, formStudentService as IFormStudentService));
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant", plan: "starter" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student", plan: "starter" });

const sampleFormDetail = {
  id: 1,
  assistantId: 7,
  title: "Course feedback",
  description: null,
  publicToken: "tok-abc",
  isActive: true,
  isResultsPublic: false,
  openAt: null,
  closeAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  subjectId: null,
  permission: "owner" as const,
  questions: [],
};

const sampleStudentFormDetail = {
  id: 1,
  title: "Course feedback",
  description: null,
  openAt: null,
  closeAt: null,
  subjectId: 3,
  questions: [],
};

// ── Public routes (no auth) ───────────────────────────────────────────────────

test("formGetPublic: a found token returns the form detail as 200", async () => {
  const app = await buildApp({ findPublicByToken: async () => ({ ok: true, value: sampleFormDetail }) });

  const res = await app.request("/forms/public/tok-abc");

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number; createdAt: string };
  assert.equal(body.id, 1);
  assert.equal(body.createdAt, "2026-01-01T00:00:00.000Z");
});

test("formGetPublic: legacy behavior preserved — a null result is sent through as 200 null, not 404", async () => {
  const app = await buildApp({ findPublicByToken: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/public/tok-missing");

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("formGetPublicResults: a missing form answers with the standard error envelope", async () => {
  // This route used to reply `{ error: "Forma nije pronađena" }` — a shape its own contract does
  // not declare, carrying Serbian prose the frontend cannot translate. On a public results link,
  // which is exactly where a wrong or expired token lands, that reached the user untranslated.
  const app = await buildApp({
    getResponseStatsByToken: async () => ({ ok: true, value: null }),
    getPublicResponsesData: async () => ({ ok: true, value: null }),
  });

  const res = await app.request("/forms/public/tok-missing/results");

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string; message: string };
  assert.equal(body.code, "FORM_NOT_FOUND");
  assert.equal("error" in body, false);
});

test("formGetPublicResults: a found form returns stats + data as 200", async () => {
  const app = await buildApp({
    getResponseStatsByToken: async () => ({ ok: true, value: { questions: [] } }),
    getPublicResponsesData: async () => ({ ok: true, value: { questions: [], responses: [] } }),
  });

  const res = await app.request("/forms/public/tok-abc/results");

  assert.equal(res.status, 200);
  const body = (await res.json()) as { stats: { questions: unknown[] }; data: { questions: unknown[] } | null };
  assert.deepEqual(body.stats, { questions: [] });
  assert.deepEqual(body.data, { questions: [], responses: [] });
});

test("formSubmitPublic: a schema-valid submission returns the preserved Serbian message as 201", async () => {
  const app = await buildApp({ submitResponse: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/forms/public/tok-abc/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ answers: { q1: "yes" } }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Odgovor je sačuvan");
});

test("formSubmitPublic: an invalid body is rejected with 400", async () => {
  const app = await buildApp({ submitResponse: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/forms/public/tok-abc/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

// ── Student routes (subject-linked forms) ────────────────────────────────────

test("formListOpenForSubject: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({}, { listOpenForSubject: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/forms/subject/3/open");

  assert.equal(res.status, 401);
});

test("formListOpenForSubject: an assistant is rejected with 403 (student-only route)", async () => {
  const app = await buildApp({}, { listOpenForSubject: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/forms/subject/3/open", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("formListOpenForSubject: a student gets a schema-valid list as 200", async () => {
  const app = await buildApp(
    {},
    {
      listOpenForSubject: async () => ({
        ok: true,
        value: [
          {
            id: 1,
            title: "Mid-term survey",
            description: null,
            subjectId: 3,
            openAt: null,
            closeAt: null,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            hasResponded: false,
            responseId: null,
          },
        ],
      }),
    },
  );

  const res = await app.request("/forms/subject/3/open", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; hasResponded: boolean }>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.hasResponded, false);
});

test("formGetStudentView: a not-available form surfaces as 403 FORM_NOT_AVAILABLE", async () => {
  const app = await buildApp({}, { getForFill: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/1/student-view", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "FORM_NOT_AVAILABLE");
});

test("formGetStudentView: an available form returns the narrowed student detail as 200", async () => {
  const app = await buildApp({}, { getForFill: async () => ({ ok: true, value: sampleStudentFormDetail }) });

  const res = await app.request("/forms/1/student-view", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number; subjectId: number };
  assert.equal(body.id, 1);
  assert.equal(body.subjectId, 3);
});

test("formGetMyResponse: a not-yet-submitted form returns null as 200", async () => {
  const app = await buildApp({}, { getMyResponse: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/1/my-response", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("formSubmitAuth: a schema-valid submission returns the preserved message + id as 201", async () => {
  const app = await buildApp({}, { submitAsStudent: async () => ({ ok: true, value: { id: 42 } }) });

  const res = await app.request("/forms/1/submit-auth", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ answers: { q1: "yes" } }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { message: string; id: number };
  assert.equal(body.message, "Odgovor je sačuvan");
  assert.equal(body.id, 42);
});

// ── Assistant routes (feature-gated: "forms") ─────────────────────────────────

test("formListForAssistant: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listForAssistant: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/forms");

  assert.equal(res.status, 401);
});

test("formListForAssistant: a student is rejected with 403", async () => {
  const app = await buildApp({ listForAssistant: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/forms", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("formListForAssistant: a plan lacking the 'forms' feature is rejected with 403", async () => {
  const app = await buildApp({ listForAssistant: async () => ({ ok: true, value: [] }) }, {}, { featuresGranted: [] });

  const res = await app.request("/forms", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("formListForAssistant: an assistant on a plan with 'forms' gets a schema-valid list as 200", async () => {
  const app = await buildApp({
    listForAssistant: async () => ({
      ok: true,
      value: [
        {
          id: 1,
          assistantId: 7,
          title: "Course feedback",
          description: null,
          publicToken: "tok-abc",
          isActive: true,
          isResultsPublic: false,
          openAt: null,
          closeAt: null,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          responses: 0,
          subjectId: null,
          permission: "owner",
        },
      ],
    }),
  });

  const res = await app.request("/forms", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("formCreate: a schema-valid body creates a form as 201", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: { id: 1, publicToken: "tok-abc" } }) });

  const res = await app.request("/forms", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Course feedback" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; publicToken: string };
  assert.equal(body.id, 1);
  assert.equal(body.publicToken, "tok-abc");
});

test("formGetForAssistant: a not-found/not-owned form surfaces as 403 FORM_NOT_FOUND_OR_FORBIDDEN", async () => {
  const app = await buildApp({ findByIdForAssistant: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "FORM_NOT_FOUND_OR_FORBIDDEN");
});

test("formGetForAssistant: a found form returns the full detail as 200", async () => {
  const app = await buildApp({ findByIdForAssistant: async () => ({ ok: true, value: sampleFormDetail }) });

  const res = await app.request("/forms/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number; publicToken: string };
  assert.equal(body.id, 1);
  assert.equal(body.publicToken, "tok-abc");
});

test("formUpdate: a schema-valid body returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ update: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/forms/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Updated title" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Forma ažurirana");
});

test("formDelete: a successful delete returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: true }) });

  const res = await app.request("/forms/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Forma obrisana");
});

test("formGetResponses: legacy behavior preserved — a null result is sent through as 200 null", async () => {
  const app = await buildApp({ getResponses: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/1/responses", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("formGetResponses: a found form returns the questions/responses shape as 200", async () => {
  const app = await buildApp({
    getResponses: async () => ({
      ok: true,
      value: {
        questions: [{ id: 1, label: "Q1", type: "text", required: true, options: [], position: 0, condition: null }],
        responses: [{ id: 1, answers: { q1: "yes" }, submittedAt: new Date("2026-01-01T00:00:00.000Z") }],
      },
    }),
  });

  const res = await app.request("/forms/1/responses", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { questions: unknown[]; responses: Array<{ submittedAt: string }> };
  assert.equal(body.questions.length, 1);
  assert.equal(body.responses[0]?.submittedAt, "2026-01-01T00:00:00.000Z");
});

test("formGetResponseStats: legacy behavior preserved — a null result is sent through as 200 null", async () => {
  const app = await buildApp({ getResponseStats: async () => ({ ok: true, value: null }) });

  const res = await app.request("/forms/1/response-stats", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("formUpdateResponse: a not-found/not-owned response surfaces as 403 RESPONSE_NOT_FOUND_OR_FORBIDDEN", async () => {
  const app = await buildApp({ updateResponse: async () => ({ ok: true, value: false }) });

  const res = await app.request("/forms/1/responses/5", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ answers: { q1: "no" } }),
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "RESPONSE_NOT_FOUND_OR_FORBIDDEN");
});

test("formUpdateResponse: a successful update returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ updateResponse: async () => ({ ok: true, value: true }) });

  const res = await app.request("/forms/1/responses/5", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ answers: { q1: "no" } }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Odgovor ažuriran");
});

test("formDeleteResponse: a not-found/not-owned response surfaces as 403 RESPONSE_NOT_FOUND_OR_FORBIDDEN", async () => {
  const app = await buildApp({ deleteResponse: async () => ({ ok: true, value: false }) });

  const res = await app.request("/forms/1/responses/5", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "RESPONSE_NOT_FOUND_OR_FORBIDDEN");
});

test("formDeleteResponse: a successful delete returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ deleteResponse: async () => ({ ok: true, value: true }) });

  const res = await app.request("/forms/1/responses/5", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Odgovor obrisan");
});

// ── Shares (owner only) ───────────────────────────────────────────────────────

test("formListShares: an owner gets a schema-valid share list as 200", async () => {
  const app = await buildApp({
    listShares: async () => ({
      ok: true,
      value: [{ assistantId: 8, firstName: "Ana", lastName: "Anić", email: "ana@example.com", permission: "view" }],
    }),
  });

  const res = await app.request("/forms/1/shares", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ assistantId: number }>;
  assert.equal(body[0]?.assistantId, 8);
});

test("formShare: a schema-valid body returns the preserved Serbian message as 201", async () => {
  const app = await buildApp({ share: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/forms/1/shares", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 8, permission: "view" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Forma podeljena");
});

test("formUnshare: a successful unshare returns the preserved Serbian message as 200", async () => {
  let receivedFormId: number | undefined;
  let receivedAssistantId: number | undefined;
  const app = await buildApp({
    unshare: async (formId, _ownerId, targetAssistantId) => {
      receivedFormId = formId;
      receivedAssistantId = targetAssistantId;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/forms/1/shares/8", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Deljenje uklonjeno");
  assert.equal(receivedFormId, 1);
  assert.equal(receivedAssistantId, 8);
});

// ── Client targeting ──────────────────────────────────────────────────────────

test("formContractManifest: android targets are formListOpenForSubject (student) + 6 assistant CRUD/stats routes (the other 3 student routes stay excluded for dynamic-answer Kotlin codegen limitations)", async () => {
  const { formContractManifest } = await import("../src/presentation/contracts/form/formContracts");

  const androidRoutes = formContractManifest.routes.filter((c) => c.clientTargets.includes("android"));

  assert.deepEqual(
    androidRoutes.map((c) => c.operationId).sort(),
    [
      "formCreate",
      "formDelete",
      "formGetForAssistant",
      "formGetResponseStats",
      "formListForAssistant",
      "formListOpenForSubject",
      "formUpdate",
    ],
  );
  for (const route of androidRoutes) {
    const expectedRole = route.operationId === "formListOpenForSubject" ? "student" : "assistant";
    assert.deepEqual(route.security, { type: "bearer", roles: [expectedRole] });
  }
});

test("formContractManifest: assistant routes all require the 'forms' feature", async () => {
  const { formContractManifest } = await import("../src/presentation/contracts/form/formContracts");

  const assistantRoutes = formContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("assistant"),
  );

  assert.equal(assistantRoutes.length, 12);
  for (const route of assistantRoutes) {
    assert.deepEqual(route.requiredFeatures, ["forms"]);
  }
});

test("formContractManifest: public routes have no security and no feature gate", async () => {
  const { formContractManifest } = await import("../src/presentation/contracts/form/formContracts");

  const publicRoutes = formContractManifest.routes.filter((c) => c.path.startsWith("/public/"));

  assert.equal(publicRoutes.length, 3);
  for (const route of publicRoutes) {
    assert.deepEqual(route.security, { type: "none" });
    assert.deepEqual(route.requiredFeatures, []);
  }
});
