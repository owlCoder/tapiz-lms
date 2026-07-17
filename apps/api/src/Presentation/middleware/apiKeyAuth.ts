import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import type { IApiKeyService } from "../../Domain/services/apiKey/IApiKeyService";
import type { ApiKeyContext } from "../../Domain/dto/apiKey/ApiKeyContext";
import type { ApiKeyScope } from "../../Domain/models/ApiKey";
import { DevHintByMessageCode, type MessageCode } from "../../shared/errorCode";
import type { StructuredError } from "../../shared/result";

declare module "hono" {
  interface ContextVariableMap {
    apiKeyContext: ApiKeyContext;
  }
}

function unauthorized(code: MessageCode): HTTPException {
  const cause: StructuredError = { code, message: DevHintByMessageCode[code] };
  return new HTTPException(401, { message: DevHintByMessageCode[code], cause });
}

/**
 * Parallel to `authenticate` (JWT), but for the public `/integrations/*` surface: reads
 * `Authorization: Bearer <apiKey>`, verifies it via `ApiKeyService`, and sets
 * `c.set("apiKeyContext", ...)` instead of `c.set("user", ...)`. There is no JWT here, so
 * `requireFeature`/`authorize` (which depend on `c.get("user")`) do not apply to this surface.
 */
export const authenticateApiKey = (apiKeyService: IApiKeyService) =>
  createMiddleware(async (c, next) => {
    const header = c.req.header("authorization");
    if (!header?.startsWith("Bearer ")) {
      throw unauthorized("API_KEY_INVALID" as MessageCode);
    }
    const result = await apiKeyService.verify(header.slice(7));
    if (!result.ok) {
      const code = typeof result.error === "string" ? "API_KEY_INVALID" : result.error.code;
      throw unauthorized(code as MessageCode);
    }
    c.set("apiKeyContext", result.value);
    await next();
  });

export const requireScope = (scope: ApiKeyScope) =>
  createMiddleware(async (c, next) => {
    const context = c.get("apiKeyContext");
    if (!context.scopes.includes(scope)) {
      const cause: StructuredError = { code: "API_KEY_SCOPE_DENIED", message: DevHintByMessageCode.API_KEY_SCOPE_DENIED };
      throw new HTTPException(403, { message: DevHintByMessageCode.API_KEY_SCOPE_DENIED, cause });
    }
    await next();
  });
