import { Hono } from "hono";
import type { IFormService } from "../../../Domain/services/form/IFormService";
import type { IFormStudentService } from "../../../Domain/services/form/IFormStudentService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode, StatusByMessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  createFormContract,
  deleteFormContract,
  deleteFormResponseContract,
  formContractManifest,
  getFormForAssistantContract,
  getFormResponseStatsContract,
  getFormResponsesContract,
  getMyFormResponseContract,
  getPublicFormContract,
  getPublicFormResultsContract,
  getStudentFormViewContract,
  listFormSharesContract,
  listFormsForAssistantContract,
  listOpenFormsForSubjectContract,
  shareFormContract,
  submitFormAsStudentContract,
  submitPublicFormContract,
  unshareFormContract,
  updateFormContract,
  updateFormResponseContract,
} from "../../contracts/form/formContracts";

export function createFormRouter(formService: IFormService, formStudentService: IFormStudentService): Hono {
  const r = new Hono();
  const svc = formService;
  const studentSvc = formStudentService;

  mountContractRouter(r, formContractManifest, {
    // --- public routes ---
    formGetPublic: async (c, { params }) => {
      const result = await svc.findPublicByToken(params.token);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getPublicFormContract, 200, result.value);
    },

    formGetPublicResults: async (c, { params }) => {
      const [statsResult, dataResult] = await Promise.all([
        svc.getResponseStatsByToken(params.token),
        svc.getPublicResponsesData(params.token),
      ]);
      if (!statsResult.ok) return sendError(c, statsResult.error, statsResult.statusCode);
      if (!statsResult.value) {
        return sendError(c, structuredError(MessageCode.FORM_NOT_FOUND), StatusByMessageCode[MessageCode.FORM_NOT_FOUND]);
      }
      if (!dataResult.ok) return sendError(c, dataResult.error, dataResult.statusCode);
      return respond(c, getPublicFormResultsContract, 200, { stats: statsResult.value, data: dataResult.value ?? null });
    },

    formSubmitPublic: async (c, { params, body }) => {
      const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      const result = await svc.submitResponse(params.token, body.answers, ip);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submitPublicFormContract, 201, { message: "Odgovor je sačuvan" });
    },

    // --- student routes (subject-linked forms) ---
    formListOpenForSubject: async (c, { params }) => {
      const result = await studentSvc.listOpenForSubject(params.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listOpenFormsForSubjectContract, 200, result.value);
    },

    formGetStudentView: async (c, { params }) => {
      const result = await studentSvc.getForFill(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.FORM_NOT_AVAILABLE), 403);
      return respond(c, getStudentFormViewContract, 200, result.value);
    },

    formGetMyResponse: async (c, { params }) => {
      const result = await studentSvc.getMyResponse(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getMyFormResponseContract, 200, result.value);
    },

    formSubmitAuth: async (c, { params, body }) => {
      const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      const result = await studentSvc.submitAsStudent(params.id, c.get("user").sub, body.answers, ip);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submitFormAsStudentContract, 201, { message: "Odgovor je sačuvan", id: result.value.id });
    },

    // --- assistant routes (feature-gated: "forms") ---
    formListForAssistant: async (c) => {
      const result = await svc.listForAssistant(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listFormsForAssistantContract, 200, result.value);
    },

    formCreate: async (c, { body }) => {
      const result = await svc.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createFormContract, 201, result.value);
    },

    formGetForAssistant: async (c, { params }) => {
      const result = await svc.findByIdForAssistant(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.FORM_NOT_FOUND_OR_FORBIDDEN), 403);
      return respond(c, getFormForAssistantContract, 200, result.value);
    },

    formUpdate: async (c, { params, body }) => {
      const result = await svc.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateFormContract, 200, { message: "Forma ažurirana" });
    },

    formDelete: async (c, { params }) => {
      const result = await svc.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteFormContract, 200, { message: "Forma obrisana" });
    },

    formGetResponses: async (c, { params }) => {
      const result = await svc.getResponses(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getFormResponsesContract, 200, result.value);
    },

    formGetResponseStats: async (c, { params }) => {
      const result = await svc.getResponseStats(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getFormResponseStatsContract, 200, result.value);
    },

    formUpdateResponse: async (c, { params, body }) => {
      const result = await svc.updateResponse(params.responseId, c.get("user").sub, body.answers);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.RESPONSE_NOT_FOUND_OR_FORBIDDEN), 403);
      return respond(c, updateFormResponseContract, 200, { message: "Odgovor ažuriran" });
    },

    formDeleteResponse: async (c, { params }) => {
      const result = await svc.deleteResponse(params.responseId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.RESPONSE_NOT_FOUND_OR_FORBIDDEN), 403);
      return respond(c, deleteFormResponseContract, 200, { message: "Odgovor obrisan" });
    },

    // --- shares (owner only) ---
    formListShares: async (c, { params }) => {
      const result = await svc.listShares(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listFormSharesContract, 200, result.value);
    },

    formShare: async (c, { params, body }) => {
      const result = await svc.share(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, shareFormContract, 201, { message: "Forma podeljena" });
    },

    formUnshare: async (c, { params }) => {
      const result = await svc.unshare(params.id, c.get("user").sub, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, unshareFormContract, 200, { message: "Deljenje uklonjeno" });
    },
  });

  return r;
}
