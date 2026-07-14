import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IPracticalActivityService } from "../src/Domain/services/knowledge/IPracticalActivityService";
import type { ISubmissionGradingService } from "../src/Domain/services/knowledge/ISubmissionGradingService";
import type { IQuestionTagService } from "../src/Domain/services/knowledge/IQuestionTagService";
import type { IQuizService } from "../src/Domain/services/knowledge/IQuizService";
import type { IQuestionBankService } from "../src/Domain/services/knowledge/IQuestionBankService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// `knowledgePracticalCreate` carries `requiredFeatures: ["practical_activities"]` —
// `requireFeature` (planGuard.ts) reads `c.get("planDefinitionService")`, which the real app
// wires as global middleware (`app.ts`). Same fake/wiring pattern as `materialContracts.test.ts`.
function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "pro", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildPracticalApp(
  practicalService: Partial<IPracticalActivityService>,
  submissionService: Partial<ISubmissionGradingService> = {},
  planFeatures: string[] = ["practical_activities"],
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createPracticalRouter } = await import("../src/Presentation/routes/knowledge/practicalRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/knowledge/practical",
    createPracticalRouter(practicalService as IPracticalActivityService, submissionService as ISubmissionGradingService),
  );
  return app;
}

async function buildKnowledgeApp(tagService?: Partial<IQuestionTagService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createKnowledgeRouter } = await import("../src/Presentation/routes/knowledge/knowledgeRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route(
    "/knowledge",
    createKnowledgeRouter(
      {} as IQuizService,
      {} as IQuestionBankService,
      {} as IPracticalActivityService,
      {} as ISubmissionGradingService,
      tagService as IQuestionTagService | undefined,
    ),
  );
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });

const sampleActivityDetail = {
  id: 1,
  subject_id: 3,
  title: "Lab 1",
  activityType: "lab",
  visibleFrom: null,
  uploadsOpenAt: null,
  uploadsCloseAt: null,
  maxFileSizeMb: 10,
  attachmentCount: 1,
  submissionCount: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  description: "Do the lab",
  allowedMimeTypes: ["application/pdf"],
  scoreColumnId: null,
  attachments: [{ id: 1, fileName: "spec.pdf", mimeType: "application/pdf", size: 1024, uploadedAt: "2026-01-01T00:00:00.000Z" }],
};

const sampleActivityModel = {
  id: 1,
  subject_id: 3,
  assistant_id: 7,
  title: "Lab 1",
  activityType: "lab",
  description: "Do the lab",
  visibleFrom: null,
  uploadsOpenAt: null,
  uploadsCloseAt: null,
  allowedMimeTypes: ["application/pdf"],
  maxFileSizeMb: 10,
  scoreColumnId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

// ── practical: authenticate-only routes (any role) ─────────────────────────────

test("knowledgePracticalBySubject: without a bearer token is rejected with 401", async () => {
  const app = await buildPracticalApp({ getActivities: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/knowledge/practical/subject/3");

  assert.equal(res.status, 401);
});

test("knowledgePracticalBySubject: a student (any authenticated role) gets 200", async () => {
  let visibleOnlyReceived: boolean | undefined;
  const app = await buildPracticalApp({
    getActivities: async (_subjectId, visibleOnly) => {
      visibleOnlyReceived = visibleOnly;
      return { ok: true, value: [] };
    },
  });

  const res = await app.request("/knowledge/practical/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(visibleOnlyReceived, true);
});

test("knowledgePracticalDetail: a schema-valid detail (nested attachments) is returned as 200", async () => {
  const app = await buildPracticalApp({ getActivity: async () => ({ ok: true, value: sampleActivityDetail }) });

  const res = await app.request("/knowledge/practical/1", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { attachments: Array<{ fileName: string }> };
  assert.equal(body.attachments[0]?.fileName, "spec.pdf");
});

// ── practical: assistant-only CRUD ──────────────────────────────────────────────

test("knowledgePracticalCreate: a student is rejected with 403", async () => {
  const app = await buildPracticalApp({ createActivity: async () => ({ ok: true, value: sampleActivityModel }) });

  const res = await app.request("/knowledge/practical/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Lab 1" }),
  });

  assert.equal(res.status, 403);
});

test("knowledgePracticalCreate: a schema-valid body returns the raw PracticalActivity model as 201", async () => {
  const app = await buildPracticalApp({ createActivity: async () => ({ ok: true, value: sampleActivityModel }) });

  const res = await app.request("/knowledge/practical/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Lab 1" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { assistant_id: number };
  assert.equal(body.assistant_id, 7);
});

test("knowledgePracticalDelete: returns the preserved Serbian message as 200", async () => {
  const app = await buildPracticalApp({ deleteActivity: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/practical/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Aktivnost obrisana");
});

test("knowledgePracticalAttachmentDelete: combined activityId+attachmentId params both validate", async () => {
  let received: { activityId?: number; attachmentId?: number } = {};
  const app = await buildPracticalApp({
    deleteAttachment: async (_assistantId, activityId, attachmentId) => {
      received = { activityId, attachmentId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/knowledge/practical/1/attachments/5", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(received.activityId, 1);
  assert.equal(received.attachmentId, 5);
});

test("knowledgePracticalAttachmentDownload: returns the download URL as 200", async () => {
  const app = await buildPracticalApp({ getAttachmentDownloadUrl: async () => ({ ok: true, value: "https://example.com/f.pdf" }) });

  const res = await app.request("/knowledge/practical/attachments/5/download", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { url: string };
  assert.equal(body.url, "https://example.com/f.pdf");
});

// ── submissions (mounted at the same /knowledge/practical prefix) ─────────────

test("knowledgeSubmissionsList: a student is rejected with 403", async () => {
  const app = await buildPracticalApp({}, { getAllSubmissions: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/knowledge/practical/1/submissions", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("knowledgeMySubmission: returns null (not submitted yet) preserved as 200", async () => {
  const app = await buildPracticalApp({}, { getMySubmission: async () => ({ ok: true, value: null }) });

  const res = await app.request("/knowledge/practical/1/my-submission", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("knowledgeSubmissionFileDelete: combined activityId+fileId params both validate", async () => {
  let received: { activityId?: number; fileId?: number } = {};
  const app = await buildPracticalApp({}, {
    deleteSubmissionFile: async (_studentId, activityId, fileId) => {
      received = { activityId, fileId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/knowledge/practical/1/submit/9", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(received.activityId, 1);
  assert.equal(received.fileId, 9);
});

test("knowledgeSubmissionFileDownload: authenticate-only (service enforces requesterRole), an assistant can call it too", async () => {
  const app = await buildPracticalApp({}, {
    getSubmissionFileDownloadUrl: async () => ({ ok: true, value: "https://example.com/sub.pdf" }),
  });

  const res = await app.request("/knowledge/practical/submission-files/9/download", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

test("knowledgeSubmissionGrade: returns the preserved Serbian message as 200", async () => {
  const app = await buildPracticalApp({}, { gradeSubmission: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/practical/submissions/1/grade", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ score: 8 }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Ocena sačuvana");
});

// ── multipart upload routes: NOT migrated, still mounted on the legacy router ──

test("POST /:activityId/attachments (NOT migrated, multipart): a missing file field returns 400", async () => {
  const app = await buildPracticalApp({ uploadAttachment: async () => ({ ok: true, value: sampleActivityDetail.attachments[0]! }) });

  const form = new FormData();
  const res = await app.request("/knowledge/practical/1/attachments", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 400);
});

test("POST /:activityId/submit (NOT migrated, multipart): a missing file field returns 400", async () => {
  const app = await buildPracticalApp({}, { uploadSubmissionFile: async () => ({ ok: true, value: sampleActivityDetail.attachments[0]! }) });

  const form = new FormData();
  const res = await app.request("/knowledge/practical/1/submit", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}` },
    body: form,
  });

  assert.equal(res.status, 400);
});

// ── tag routes mounted at top-level /knowledge (not /banks), conditional ──────

test("knowledgeTagUpdate: when no tagService is supplied, the route does not exist (404)", async () => {
  const app = await buildKnowledgeApp(undefined);

  const res = await app.request("/knowledge/tags/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "easy", color: "#6366f1" }),
  });

  assert.equal(res.status, 404);
});

test("knowledgeTagUpdate: when tagService is supplied, returns the updated QuestionTag as 200", async () => {
  const app = await buildKnowledgeApp({
    updateTag: async () => ({ ok: true, value: { id: 1, bank_id: 1, name: "easy", color: "#6366f1" } }),
  });

  const res = await app.request("/knowledge/tags/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "easy", color: "#6366f1" }),
  });

  assert.equal(res.status, 200);
});

test("knowledgeTagDelete: returns the preserved Serbian message as 200", async () => {
  const app = await buildKnowledgeApp({ deleteTag: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/tags/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Tag obrisan");
});

test("knowledgeQuestionBulkTagsSet: returns the preserved Serbian message as 200", async () => {
  const app = await buildKnowledgeApp({ setBulkQuestionTags: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/questions/bulk-tags", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assignments: [{ questionId: 1, tagIds: [1, 2] }] }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Tagovi postavljeni");
});

test("knowledgeQuestionTagsSet: returns the preserved Serbian message as 200", async () => {
  const app = await buildKnowledgeApp({ setQuestionTags: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/questions/1/tags", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ tagIds: [1, 2] }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Tagovi postavljeni");
});

// ── Client targeting ────────────────────────────────────────────────────────────

test("practicalContractManifest + submissionContractManifest + tagContractManifest: every route is typescript-only (no android target)", async () => {
  const { practicalContractManifest } = await import("../src/Presentation/contracts/knowledge/practicalContracts");
  const { submissionContractManifest } = await import("../src/Presentation/contracts/knowledge/submissionContracts");
  const { tagContractManifest } = await import("../src/Presentation/contracts/knowledge/tagContracts");

  for (const manifest of [practicalContractManifest, submissionContractManifest, tagContractManifest]) {
    for (const route of manifest.routes) {
      assert.deepEqual(route.clientTargets, ["typescript"]);
    }
  }
});
