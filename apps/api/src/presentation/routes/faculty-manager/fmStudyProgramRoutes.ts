import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  fmCreateStudyProgramContract,
  fmGetStudyProgramsContract,
  fmSetStudyProgramActiveContract,
  fmUpdateStudyProgramContract,
  fmStudyProgramContractManifest,
} from "../../contracts/facultyManager/facultyManagerContracts";

export function createFmStudyProgramRouter(fmService: IFacultyManagerService): Hono {
  const r = new Hono();

  mountContractRouter(r, fmStudyProgramContractManifest, {
    fmGetStudyPrograms: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getStudyPrograms(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetStudyProgramsContract, 200, result.value);
    },

    fmCreateStudyProgram: async (c, { body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.createStudyProgram(facultyId, body.name, body.shortName, body.fullName, body.englishName);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmCreateStudyProgramContract, 201, result.value);
    },

    fmUpdateStudyProgram: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.updateStudyProgram(params.id, facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmUpdateStudyProgramContract, 200, result.value);
    },

    fmSetStudyProgramActive: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.setStudyProgramActive(params.id, facultyId, body.isActive);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmSetStudyProgramActiveContract, 200, result.value);
    },
  });

  return r;
}
