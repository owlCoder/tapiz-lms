import { Hono } from "hono";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  examAssignSlotContract,
  examContractManifest,
  examEligibilityListContract,
  examEligibilitySetContract,
  examMyTermsContract,
  examRegisterContract,
  examRegistrationListContract,
  examSeatingGenerateContract,
  examSeatingListContract,
  examPaperPackageListContract,
  examPaperPackageCreateContract,
  examPaperPackageGetContract,
  examPaperPackageFinalizeContract,
  assessmentBlueprintGetContract,
  examTermCreateContract,
  examTermDeleteContract,
  examTermListContract,
  examTermUpdateContract,
  examUnregisterContract,
} from "../../contracts/exam/examContracts";
import { respond } from "../../contracts/respond";

export function createExamRouter(examService: IExamService): Hono {
  const r = new Hono();

  mountContractRouter(r, examContractManifest, {
    examTermList: async (c, { params }) => {
      const result = await examService.listTerms(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examTermListContract, 200, result.value);
    },

    examTermCreate: async (c, { params, body }) => {
      const result = await examService.createTerm(c.get("user").sub, params.subjectId, {
        name: body.name,
        examAt: new Date(body.examAt),
        location: body.location,
        registrationDeadline: body.registrationDeadline != null ? new Date(body.registrationDeadline) : null,
        maxSeats: body.maxSeats ?? null,
        notes: body.notes,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examTermCreateContract, 201, result.value);
    },

    examTermUpdate: async (c, { params, body }) => {
      const result = await examService.updateTerm(c.get("user").sub, params.id, {
        name: body.name,
        examAt: body.examAt !== undefined ? new Date(body.examAt) : undefined,
        location: body.location,
        registrationDeadline: body.registrationDeadline !== undefined
          ? (body.registrationDeadline === null ? null : new Date(body.registrationDeadline))
          : undefined,
        maxSeats: body.maxSeats,
        notes: body.notes,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examTermUpdateContract, 200, result.value);
    },

    examTermDelete: async (c, { params }) => {
      const result = await examService.deleteTerm(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examTermDeleteContract, 200, { ok: true });
    },

    examRegistrationList: async (c, { params }) => {
      const result = await examService.listRegistrations(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examRegistrationListContract, 200, result.value);
    },

    examMyTerms: async (c) => {
      const result = await examService.listMyTerms(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examMyTermsContract, 200, result.value);
    },

    examRegister: async (c, { params, body }) => {
      const result = await examService.register(c.get("user").sub, params.id, body.confirmConflict ?? false);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examRegisterContract, 201, { ok: true });
    },

    examUnregister: async (c, { params }) => {
      const result = await examService.unregister(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examUnregisterContract, 200, { ok: true });
    },

    examAssignSlot: async (c, { params, body }) => {
      const result = await examService.assignSlot(
        c.get("user").sub,
        params.id,
        params.registrationId,
        body.assignedSlotAt != null ? new Date(body.assignedSlotAt) : null,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examAssignSlotContract, 200, result.value);
    },

    examEligibilityList: async (c, { params }) => {
      const result = await examService.listEligibilityConditions(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examEligibilityListContract, 200, result.value);
    },

    examEligibilitySet: async (c, { params, body }) => {
      const result = await examService.setEligibilityConditions(c.get("user").sub, params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examEligibilitySetContract, 200, result.value);
    },

    examSeatingGenerate: async (c, { params }) => {
      const result = await examService.generateSeatingChart(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examSeatingGenerateContract, 200, result.value);
    },

    examSeatingList: async (c, { params }) => {
      const result = await examService.getSeatingChart(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examSeatingListContract, 200, result.value);
    },

    examPaperPackageList: async (c, { params }) => {
      const result = await examService.listPaperPackages(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examPaperPackageListContract, 200, result.value);
    },

    examPaperPackageCreate: async (c, { params, body }) => {
      const result = await examService.createPaperPackage(c.get("user").sub, params.subjectId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examPaperPackageCreateContract, 201, result.value);
    },

    examPaperPackageGet: async (c, { params }) => {
      const result = await examService.getPaperPackage(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examPaperPackageGetContract, 200, result.value);
    },

    examPaperPackageFinalize: async (c, { params }) => {
      const result = await examService.finalizePaperPackage(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, examPaperPackageFinalizeContract, 200, result.value);
    },

    assessmentBlueprintGet: async (c, { params }) => {
      const result = await examService.getAssessmentBlueprint(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, assessmentBlueprintGetContract, 200, result.value);
    },
  });

  return r;
}
