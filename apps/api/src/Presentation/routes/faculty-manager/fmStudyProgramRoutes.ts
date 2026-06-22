import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import {
  createStudyProgramSchema,
  studyProgramActivateSchema,
  idParamSchema,
} from "../../schemas/faculty-manager/facultyManagerSchemas";

export function createFmStudyProgramRouter(fmService: IFacultyManagerService): Hono {
  const r = new Hono();

  r.get("/study-programs", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await fmService.getStudyPrograms(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/study-programs", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const body = await parseBody(c, createStudyProgramSchema);
    const result = await fmService.createStudyProgram(facultyId, body.name, body.shortName, body.fullName, body.englishName);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/study-programs/:id/activate", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, studyProgramActivateSchema);
    const result = await fmService.setStudyProgramActive(id, facultyId, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
