import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { CourseDesignWorkspaceDto } from "../src/Domain/dto/courseDesign/CourseDesignDto";
import type { ICourseDesignService } from "../src/Domain/services/courseDesign/ICourseDesignService";
import { Ok } from "../src/shared/result";

process.env.JWT_SECRET = "test-secret";

const workspace: CourseDesignWorkspaceDto = {
  subject: { id: 3, name: "Algoritmi", code: "ALG", academicYear: "2026/2027" },
  version: 1,
  hasDraft: false,
  draftUpdatedAt: null,
  nodes: [],
  edges: [],
  diagnostics: [],
  workload: { overloadThresholdMinutes: 480, current: [], planned: [] },
  changes: [],
  plan: { prerequisites: [], estimates: [], scheduleChanges: [] },
};

async function buildApp(service: Partial<ICourseDesignService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createCourseDesignRouter } = await import("../src/Presentation/routes/courseDesign/courseDesignRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/course-design", createCourseDesignRouter(service as ICourseDesignService));
  return app;
}

const assistantToken = () => jwt.sign({ sub: 44, role: "assistant", email: "teacher@example.com" }, process.env.JWT_SECRET as string);
const request = (app: Hono, path: string, init?: RequestInit) => app.request(path, {
  ...init,
  headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json", ...init?.headers },
});

test("courseDesignGet: returns a schema-valid planning workspace", async () => {
  const app = await buildApp({ getWorkspace: async (assistantId, subjectId) => {
    assert.equal(assistantId, 44);
    assert.equal(subjectId, 3);
    return Ok(workspace);
  } });
  const response = await request(app, "/course-design/subjects/3");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), workspace);
});

test("courseDesignSaveDraft: validates and forwards the optimistic base version", async () => {
  const app = await buildApp({ saveDraft: async (_assistantId, subjectId, input) => {
    assert.equal(subjectId, 3);
    assert.equal(input.baseVersion, 1);
    assert.deepEqual(input.plan, workspace.plan);
    return Ok({ ...workspace, hasDraft: true });
  } });
  const response = await request(app, "/course-design/subjects/3/draft", {
    method: "PUT",
    body: JSON.stringify({ baseVersion: 1, plan: workspace.plan }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json() as { hasDraft: boolean }).hasDraft, true);
});

test("courseDesignDiscardDraft: discards only through the assistant contract", async () => {
  const app = await buildApp({ discardDraft: async (assistantId, subjectId) => {
    assert.equal(assistantId, 44);
    assert.equal(subjectId, 3);
    return Ok(workspace);
  } });
  const response = await request(app, "/course-design/subjects/3/draft", { method: "DELETE" });
  assert.equal(response.status, 200);
});

test("courseDesignPublish: publishes through the guarded assistant contract", async () => {
  const app = await buildApp({ publish: async (assistantId, subjectId) => {
    assert.equal(assistantId, 44);
    assert.equal(subjectId, 3);
    return Ok({ ...workspace, version: 2 });
  } });
  const response = await request(app, "/course-design/subjects/3/publish", { method: "POST" });
  assert.equal(response.status, 200);
  assert.equal((await response.json() as { version: number }).version, 2);
});
