import test from "node:test";
import assert from "node:assert/strict";

import { PostService } from "../src/Application/services/post/PostService";
import { MaterialService } from "../src/Application/services/material/MaterialService";
import { PracticalActivityBaseService } from "../src/Application/services/knowledge/PracticalActivityBaseService";
import type { IPostBaseService } from "../src/Domain/services/post/IPostBaseService";
import type { IPostAttachmentService } from "../src/Domain/services/post/IPostAttachmentService";
import type { IMaterialBaseService } from "../src/Domain/services/material/IMaterialBaseService";
import type { IMaterialAttachmentService } from "../src/Domain/services/material/IMaterialAttachmentService";
import type { IPracticalActivityRepository } from "../src/Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type { IFileStorageProvider } from "../src/Domain/ports/IFileStorageProvider";
import type { ILogger } from "../src/Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../src/Infrastructure/storage/SubjectScopeResolver";
import { ErrCode, Ok } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";

const item = { id: 99, subject_id: 3, title: "t" };

function cleanupSpy() {
  const spy = { ran: false };
  const prepareFileCleanup = async () => Ok(async () => { spy.ran = true; });
  return { spy, attachment: { prepareFileCleanup } };
}

for (const allowed of [false, true]) {
  const name = allowed ? "removes the files after the row" : "keeps the files when the delete is refused";
  const outcome = async () => (allowed ? Ok(undefined) : ErrCode(MessageCode.INTERNAL_ERROR));

  test(`PostService.delete ${name}`, async () => {
    const base = { getById: async () => Ok(item), delete: outcome } as unknown as IPostBaseService;
    const { spy, attachment } = cleanupSpy();
    await new PostService(base, attachment as unknown as IPostAttachmentService).delete(7, 99);
    assert.equal(spy.ran, allowed);
  });

  test(`MaterialService.delete ${name}`, async () => {
    const base = { getById: async () => Ok(item), delete: outcome } as unknown as IMaterialBaseService;
    const { spy, attachment } = cleanupSpy();
    await new MaterialService(base, attachment as unknown as IMaterialAttachmentService).delete(7, 99);
    assert.equal(spy.ran, allowed);
  });

  test(`PracticalActivityBaseService.deleteActivity ${name}`, async () => {
    const removed: string[] = [];
    const repo = {
      findAttachmentsByActivity: async () => Ok([{ fileId: "a" }]),
      findAllSubmissionFilesByActivity: async () => Ok([{ fileId: "b" }]),
      findById: async () => Ok(item),
      delete: async () => Ok(allowed),
    } as unknown as IPracticalActivityRepository;
    const storage = { disabled: false, delete: async (id: string) => { removed.push(id); } } as unknown as IFileStorageProvider;
    const resolver = { resolveSubjectScope: async () => ({}) } as unknown as SubjectScopeResolver;
    const result = await new PracticalActivityBaseService(repo, storage, {} as ILogger, resolver, {} as never, {} as never).deleteActivity(7, 99);
    assert.equal(result.ok, allowed);
    assert.deepEqual(removed, allowed ? ["a", "b"] : []);
  });
}
