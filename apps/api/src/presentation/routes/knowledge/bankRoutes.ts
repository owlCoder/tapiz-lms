import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  bankAttemptsExportContract,
  bankContractManifest,
  bankCreateContract,
  bankDeleteContract,
  bankDeleteSummaryContract,
  bankDetailContract,
  bankDrawByDistributionContract,
  bankDrawRandomContract,
  bankImportContract,
  bankLinkSubjectContract,
  bankUnlinkSubjectContract,
  bankQuestionBulkCreateContract,
  bankQuestionCreateContract,
  bankQuestionDeleteContract,
  bankQuestionUpdateContract,
  bankQuestionsPagedContract,
  bankTagCreateContract,
  bankTagsListContract,
  bankUpdateContract,
  banksBySubjectContract,
} from "../../contracts/knowledge/bankContracts";
import type { ContractHandlers, ContractManifest } from "../../contracts/defineContract";

export function createBankRouter(
  bankService: IQuestionBankService,
  tagService?: IQuestionTagService,
): Hono {
  const r = new Hono();

  const handlers: Partial<ContractHandlers<typeof bankContractManifest>> = {
    knowledgeBanksBySubject: async (c, { params, query }) => {
      const result = await bankService.getBanksPaged(params.subjectId, c.get("user").sub, { page: query.page, limit: query.limit });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, banksBySubjectContract, 200, result.value);
    },

    knowledgeBankDeleteSummary: async (c, { params }) => {
      const result = await bankService.getDeleteSummary(c.get("user").sub, params.bankId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankDeleteSummaryContract, 200, result.value);
    },

    knowledgeBankAttemptsExport: async (c, { params }) => {
      const result = await bankService.getAttemptsExport(c.get("user").sub, params.bankId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankAttemptsExportContract, 200, result.value);
    },

    knowledgeBankDetail: async (c, { params }) => {
      const result = await bankService.getBankDetail(params.bankId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankDetailContract, 200, result.value);
    },

    knowledgeBankQuestionsPaged: async (c, { params, query }) => {
      const result = await bankService.getQuestionsPaged(params.bankId, c.get("user").sub, {
        page: query.page,
        limit: query.limit,
        search: query.search,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankQuestionsPagedContract, 200, result.value);
    },

    knowledgeBankDrawRandom: async (c, { params, query }) => {
      const result = await bankService.drawRandomQuestions(params.bankId, c.get("user").sub, query.count);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankDrawRandomContract, 200, result.value);
    },

    knowledgeBankImport: async (c, { params, body }) => {
      const result = await bankService.importBank(c.get("user").sub, params.subjectId, body.name, body.questions);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankImportContract, 201, result.value);
    },

    knowledgeBankCreate: async (c, { params, body }) => {
      const result = await bankService.createBank(c.get("user").sub, params.subjectId, { name: body.name });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankCreateContract, 201, result.value);
    },

    knowledgeBankUpdate: async (c, { params, body }) => {
      const result = await bankService.updateBank(c.get("user").sub, params.bankId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankUpdateContract, 200, result.value);
    },

    knowledgeBankDelete: async (c, { params }) => {
      const result = await bankService.deleteBank(c.get("user").sub, params.bankId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankDeleteContract, 200, { message: "Banka pitanja obrisana" });
    },

    knowledgeBankLinkSubject: async (c, { params }) => {
      const result = await bankService.linkBankToSubject(c.get("user").sub, params.bankId, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankLinkSubjectContract, 201, { message: "Banka povezana sa predmetom" });
    },

    knowledgeBankUnlinkSubject: async (c, { params }) => {
      const result = await bankService.unlinkBankFromSubject(c.get("user").sub, params.bankId, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankUnlinkSubjectContract, 200, { message: "Banka uklonjena sa predmeta" });
    },

    knowledgeBankQuestionCreate: async (c, { params, body }) => {
      const result = await bankService.addQuestion(c.get("user").sub, params.bankId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankQuestionCreateContract, 201, result.value);
    },

    knowledgeBankQuestionBulkCreate: async (c, { params, body }) => {
      const result = await bankService.addQuestionsBulk(c.get("user").sub, params.bankId, body.questions);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankQuestionBulkCreateContract, 201, result.value);
    },

    knowledgeBankQuestionUpdate: async (c, { params, body }) => {
      const result = await bankService.updateQuestion(c.get("user").sub, params.bankId, params.questionId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankQuestionUpdateContract, 200, result.value);
    },

    knowledgeBankQuestionDelete: async (c, { params }) => {
      const result = await bankService.deleteQuestion(c.get("user").sub, params.bankId, params.questionId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankQuestionDeleteContract, 200, { message: "Pitanje obrisano" });
    },
  };

  if (tagService) {
    handlers.knowledgeBankTagsList = async (c, { params }) => {
      const result = await tagService.listTags(params.bankId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankTagsListContract, 200, result.value);
    };

    handlers.knowledgeBankTagCreate = async (c, { params, body }) => {
      const result = await tagService.createTag(params.bankId, c.get("user").sub, body.name.trim(), body.color);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankTagCreateContract, 201, result.value);
    };

    handlers.knowledgeBankDrawByDistribution = async (c, { params, body }) => {
      const result = await tagService.drawByDistribution(params.bankId, c.get("user").sub, body.distribution);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bankDrawByDistributionContract, 200, result.value);
    };
  }

  // Preserve the legacy `if (tagService)` gate exactly: when no `tagService` is supplied, the
  // three tag routes are never registered at all (404, not just unimplemented) — same as the
  // legacy router never calling `r.get("/:bankId/tags", ...)` etc. in that branch. We filter the
  // manifest's routes down to only the operationIds we actually have handlers for before mounting.
  const manifest: ContractManifest = tagService
    ? bankContractManifest
    : {
        ...bankContractManifest,
        routes: bankContractManifest.routes.filter(
          (route) =>
            route.operationId !== "knowledgeBankTagsList" &&
            route.operationId !== "knowledgeBankTagCreate" &&
            route.operationId !== "knowledgeBankDrawByDistribution",
        ),
      };

  mountContractRouter(r, manifest as typeof bankContractManifest, handlers as ContractHandlers<typeof bankContractManifest>);

  return r;
}
