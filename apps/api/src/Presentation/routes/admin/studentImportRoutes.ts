import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IStudentImportService } from "../../../Domain/services/admin/IStudentImportService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  studentImportCommitContract,
  studentImportContractManifest,
  studentImportPreviewContract,
} from "../../contracts/admin/studentImportContracts";
import { respond } from "../../contracts/respond";

export function createStudentImportRouter(importService: IStudentImportService): Hono {
  const r = new Hono();

  mountContractRouter(r, studentImportContractManifest, {
    studentImportPreview: async (c, { body }) => {
      const result = await importService.preview(body.csv);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentImportPreviewContract, 200, result.value);
    },

    studentImportCommit: async (c, { body }) => {
      const user = c.get("user");
      // Imported students are bound to the caller's own faculty; the payload has no say in it.
      if (!user.facultyId) {
        return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 403);
      }
      const result = await importService.commit(body.csv, user.universityId ?? null, user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentImportCommitContract, 200, result.value);
    },
  });

  return r;
}
