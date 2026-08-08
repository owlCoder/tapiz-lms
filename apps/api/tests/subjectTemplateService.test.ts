import { test } from "node:test";
import assert from "node:assert/strict";
import { SubjectTemplateService } from "../src/Application/services/subject/SubjectTemplateService";
import type { ISubjectService } from "../src/Domain/services/subject/ISubjectService";
import type { ISubjectTemplateRepository } from "../src/Domain/repositories/subject/ISubjectTemplateRepository";
import { eligibleQuizQuestionLinks } from "../src/Infrastructure/repositories/subject/SubjectTemplateRepository";

test("SubjectTemplateService keeps legacy defaults and scopes copied assistants to the source subject", async () => {
  let receivedCopy: unknown[] = [];
  const subjectService: Partial<ISubjectService> = {
    getSubjectAssistants: async () => ({ ok: true, value: [
      { id: 7, firstName: "Owner", lastName: "One", email: "owner@example.com", isOwner: true },
      { id: 8, firstName: "Co", lastName: "Teacher", email: "co@example.com", isOwner: false },
    ] }),
    create: async () => ({ ok: true, value: { id: 99, academicYear: "2026/2027" } as never }),
    addAssistant: async () => ({ ok: true, value: undefined }),
  };
  const repository: Partial<ISubjectTemplateRepository> = {
    copy: async (...args) => {
      receivedCopy = args;
      return { ok: true, value: {
        copiedSyllabusWeekCount: 0, copiedSheetCount: 1, copiedQuizCount: 0, copiedFormCount: 0,
        copiedMaterialCount: 0, copiedPostTemplateCount: 0, clonedColumnCount: 3,
      } };
    },
  };
  const service = new SubjectTemplateService(subjectService as ISubjectService, repository as ISubjectTemplateRepository);

  const result = await service.createFromTemplate(7, {
    templateSubjectId: 44,
    name: "New subject",
    code: "NEW",
    copyAssistantIds: [8, 999, 7],
    copyMaterials: false,
  });

  assert.equal(result.ok, true);
  assert.deepEqual(receivedCopy, [44, 99, 7, 7, "2026/2027", {
    copySyllabus: false, copyScoreSheet: true, copyQuizzes: false, copyForms: false,
    copyMaterials: false, copyPostTemplates: false, shiftDeadlines: true,
  }]);
  if (result.ok) {
    assert.equal(result.value.copiedAssistantCount, 1);
    assert.equal(result.value.clonedColumnCount, 3);
  }
});

test("SubjectTemplateService never turns a co-assistant's subject access into private post-template access", async () => {
  let options: unknown;
  const subjectService: Partial<ISubjectService> = {
    getSubjectAssistants: async () => ({ ok: true, value: [
      { id: 7, firstName: "Owner", lastName: "One", email: "owner@example.com", isOwner: true },
      { id: 8, firstName: "Co", lastName: "Teacher", email: "co@example.com", isOwner: false },
    ] }),
    create: async () => ({ ok: true, value: { id: 99, academicYear: "2026/2027" } as never }),
    addAssistant: async () => ({ ok: true, value: undefined }),
  };
  const repository: Partial<ISubjectTemplateRepository> = {
    copy: async (...args) => {
      options = args[5];
      return { ok: true, value: { copiedSyllabusWeekCount: 0, copiedSheetCount: 0, copiedQuizCount: 0, copiedFormCount: 0, copiedMaterialCount: 0, copiedPostTemplateCount: 0, clonedColumnCount: 0 } };
    },
  };
  const service = new SubjectTemplateService(subjectService as ISubjectService, repository as ISubjectTemplateRepository);
  const result = await service.createFromTemplate(8, { templateSubjectId: 44, name: "New", code: "NEW", copyAssistantIds: [], copyMaterials: false, copyPostTemplates: true });
  assert.equal(result.ok, true);
  assert.deepEqual(options, { copySyllabus: false, copyScoreSheet: true, copyQuizzes: false, copyForms: false, copyMaterials: false, copyPostTemplates: true, shiftDeadlines: true });
  if (result.ok) assert.equal(result.value.copiedPostTemplateCount, 0);
});

test("shared question-bank rollover drops a quiz reference outside the template's eligible banks", () => {
  const links = eligibleQuizQuestionLinks([
    { quiz_id: 1, question_id: 10, position: 0 },
    { quiz_id: 1, question_id: 999, position: 1 },
  ], new Map([[10, 110]]));
  assert.deepEqual(links, [{ quiz_id: 1, question_id: 10, position: 0 }]);
});
