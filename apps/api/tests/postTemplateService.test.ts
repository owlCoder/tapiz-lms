import { test } from "node:test";
import assert from "node:assert/strict";
import { PostTemplateService } from "../src/Application/services/post/PostTemplateService";
import type { IPostTemplateRepository } from "../src/Domain/repositories/post/IPostTemplateRepository";
import type { ISubjectAssistantBaseRepository } from "../src/Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";

test("PostTemplateService rejects a scoped template for a subject outside the assistant's faculty", async () => {
  let persisted = false;
  let checkedSubjectId: number | undefined;
  const repo: Partial<IPostTemplateRepository> = {
    create: async () => {
      persisted = true;
      return { ok: true, value: {} as never };
    },
  };
  const subjectAccess: Partial<ISubjectAssistantBaseRepository> = {
    hasAccess: async (_assistantId, subjectId) => {
      checkedSubjectId = subjectId;
      return { ok: true, value: false };
    },
  };
  const service = new PostTemplateService(
    repo as IPostTemplateRepository,
    subjectAccess as ISubjectAssistantBaseRepository,
  );

  const result = await service.create(7, {
    name: "Cross-faculty template",
    content: "{}",
    subjectId: 999,
  });

  assert.equal(checkedSubjectId, 999);
  assert.equal(persisted, false);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "SUBJECT_ACCESS_DENIED");
});

test("PostTemplateService preserves legacy assistant-global templates without a subject lookup", async () => {
  let checked = false;
  const repo: Partial<IPostTemplateRepository> = {
    create: async () => ({ ok: true, value: {} as never }),
  };
  const subjectAccess: Partial<ISubjectAssistantBaseRepository> = {
    hasAccess: async () => {
      checked = true;
      return { ok: true, value: true };
    },
  };
  const service = new PostTemplateService(
    repo as IPostTemplateRepository,
    subjectAccess as ISubjectAssistantBaseRepository,
  );

  const result = await service.create(7, { name: "Legacy", content: "{}" });

  assert.equal(result.ok, true);
  assert.equal(checked, false);
});
