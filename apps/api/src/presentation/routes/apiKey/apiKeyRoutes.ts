import { Hono } from "hono";
import type { IApiKeyService } from "../../../Domain/services/apiKey/IApiKeyService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  apiKeyContractManifest,
  apiKeyCreateContract,
  apiKeyListContract,
  apiKeyRevokeContract,
} from "../../contracts/apiKey/apiKeyContracts";

export function createApiKeyRouter(apiKeyService: IApiKeyService): Hono {
  const r = new Hono();

  mountContractRouter(r, apiKeyContractManifest, {
    apiKeyList: async (c, { query }) => {
      const user = c.get("user");
      // faculty_manager is scoped to their own institution regardless of query params;
      // super_admin may pass an explicit filter or see everything. A faculty_manager's JWT
      // always carries both universityId and facultyId (their parent university + own faculty),
      // but api_keys are bound to exactly one level — pass only facultyId, never both, or the
      // repository's AND-based filter matches nothing for a faculty-bound key.
      const scope = user.role === "faculty_manager"
        ? { facultyId: user.facultyId ?? undefined }
        : { universityId: query.universityId, facultyId: query.facultyId };
      const result = await apiKeyService.list(scope);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiKeyListContract, 200, result.value);
    },

    apiKeyCreate: async (c, { body }) => {
      const user = c.get("user");
      if (user.role === "faculty_manager") {
        // A faculty_manager may only issue keys bound to their own faculty — never another
        // institution, and never a university-wide key (they don't manage at that level).
        if (body.universityId || body.facultyId !== user.facultyId) {
          return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
        }
      }
      const result = await apiKeyService.create(user.sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiKeyCreateContract, 201, result.value);
    },

    apiKeyRevoke: async (c, { params }) => {
      const user = c.get("user");
      const scope = user.role === "faculty_manager"
        ? { facultyId: user.facultyId ?? undefined }
        : undefined;
      const result = await apiKeyService.revoke(params.id, scope);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, apiKeyRevokeContract, 200, result.value);
    },
  });

  return r;
}
