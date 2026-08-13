import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ITodoService } from "../src/Domain/services/todo/ITodoService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(todoService: Partial<ITodoService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createTodoRouter } = await import("../src/presentation/routes/todo/todoRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/todos", createTodoRouter(todoService as ITodoService));
  return app;
}

const sampleTodo = {
  id: 1,
  assistant_id: 7,
  content: "Grade exams",
  is_done: false,
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });

test("todoList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleTodo] }) });

  const res = await app.request("/todos");

  assert.equal(res.status, 401);
});

test("todoList: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleTodo] }) });

  const res = await app.request("/todos", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("todoList: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleTodo] }) });

  const res = await app.request("/todos", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("todoList: an invalid response shape (non-boolean is_done) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    list: async () => ({ ok: true, value: [{ ...sampleTodo, is_done: "no" as never }] }),
  });

  const res = await app.request("/todos", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("todoCreate: an invalid body (empty content) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleTodo }) });

  const res = await app.request("/todos", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ content: "" }),
  });

  assert.equal(res.status, 400);
});

test("todoCreate: a schema-valid body from an assistant is created as 201", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleTodo }) });

  const res = await app.request("/todos", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ content: "Grade exams" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("todoUpdate: an invalid id param is rejected with 400", async () => {
  const app = await buildApp({ update: async () => ({ ok: true, value: sampleTodo }) });

  const res = await app.request("/todos/not-a-number", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ is_done: true }),
  });

  assert.equal(res.status, 400);
});

test("todoUpdate: a schema-valid body from an assistant returns the updated todo as 200", async () => {
  const app = await buildApp({ update: async () => ({ ok: true, value: { ...sampleTodo, is_done: true } }) });

  const res = await app.request("/todos/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ is_done: true }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { is_done: boolean };
  assert.equal(body.is_done, true);
});

test("todoUpdate: a not-found service error surfaces as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ update: async () => ErrCode(MessageCode.TASK_NOT_FOUND) });

  const res = await app.request("/todos/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ is_done: true }),
  });

  assert.equal(res.status, 404);
});

test("todoUpdate: the contract declares a 404 response (matches the runtime TASK_NOT_FOUND behavior)", async () => {
  const { updateTodoContract } = await import("../src/presentation/contracts/todo/todoContracts");

  assert.ok(updateTodoContract.responses[404], "updateTodoContract must declare a 404 response");
});

test("todoDelete: an invalid id param is rejected with 400", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/todos/not-a-number", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("todoDelete: a schema-valid delete returns the preserved `{ ok: true }` body", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/todos/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
});

test("todoDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/todos/1", { method: "DELETE" });

  assert.equal(res.status, 401);
});
