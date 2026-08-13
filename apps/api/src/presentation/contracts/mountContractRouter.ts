import type { Hono, MiddlewareHandler } from "hono";
import { authenticate, authorize, optionalAuthenticate, requireBasicAuthHeader, requireHeader } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { authenticateApiKey, requireScope } from "../middleware/apiKeyAuth";
import type { IApiKeyService } from "../../Domain/services/apiKey/IApiKeyService";
import type { ApiKeyScope } from "../../Domain/models/ApiKey";
import { parseBody, parseCookies, parseFormBody, parseHeaders, parseParams, parseQuery } from "../middleware/validate";
import type { ContractHandlers, ContractManifest, ParsedRequest, RouteContract } from "./defineContract";

function middlewareFor(contract: RouteContract, apiKeyService?: IApiKeyService): MiddlewareHandler[] {
  const chain: MiddlewareHandler[] = [];

  switch (contract.security.type) {
    case "none":
      break;
    case "optionalBearer":
      chain.push(optionalAuthenticate);
      break;
    case "bearer":
      chain.push(authenticate, authorize(...contract.security.roles));
      break;
    case "basic":
      chain.push(requireBasicAuthHeader);
      break;
    case "requiredHeader":
      chain.push(requireHeader(contract.security.name, contract.security.value));
      break;
    case "apiKey":
      if (!apiKeyService) throw new Error(`Contract "${contract.operationId}" uses apiKey security but no apiKeyService was passed to mountContractRouter`);
      chain.push(authenticateApiKey(apiKeyService), requireScope(contract.security.scope as ApiKeyScope));
      break;
  }

  for (const feature of contract.requiredFeatures) {
    chain.push(requireFeature(feature));
  }

  return chain;
}

async function parseRequest(c: import("hono").Context, contract: RouteContract): Promise<ParsedRequest<RouteContract["request"]>> {
  const { request } = contract;

  let body: unknown;
  if (request.body) {
    body =
      request.contentType === "multipart/form-data" || request.contentType === "application/x-www-form-urlencoded"
        ? await parseFormBody(c, request.body)
        : await parseBody(c, request.body);
  }

  return {
    body,
    params: request.params ? parseParams(c, request.params) : undefined,
    query: request.query ? parseQuery(c, request.query) : undefined,
    headers: request.headers ? parseHeaders(c, request.headers) : undefined,
    cookies: request.cookies ? parseCookies(c, request.cookies) : undefined,
  } as ParsedRequest<RouteContract["request"]>;
}

/**
 * Registers every route in a contract manifest onto a Hono router. `method`/`path` and the
 * auth/feature middleware chain come exclusively from the manifest's contracts — `handlers`
 * carries only handler functions, never path/method/middleware (single source of truth; no
 * parallel registration).
 *
 * Registers at `contract.path` only (NOT `manifest.prefix + contract.path`): the router passed
 * in is expected to be mounted at `manifest.prefix` by the caller via `app.route(prefix, router)`,
 * exactly like the pre-contract handwritten routers. `manifest.prefix` is the source of truth for
 * the OpenAPI document (`buildOpenApiDocument`), which computes the full path itself.
 */
export function mountContractRouter<M extends ContractManifest>(
  router: Hono,
  manifest: M,
  handlers: ContractHandlers<M>,
  options?: { apiKeyService?: IApiKeyService },
): void {
  for (const contract of manifest.routes) {
    const mw = middlewareFor(contract, options?.apiKeyService);
    const handler = (handlers as unknown as Record<string, RouteContract>)[contract.operationId] as unknown as (
      c: import("hono").Context,
      parsed: ParsedRequest<RouteContract["request"]>,
    ) => Promise<Response> | Response;

    const register = router[contract.method].bind(router) as (
      path: string,
      ...handlers: Array<MiddlewareHandler | ((c: import("hono").Context) => Promise<Response> | Response)>
    ) => unknown;

    register(contract.path, ...mw, async (c: import("hono").Context) => {
      const parsed = await parseRequest(c, contract);
      return handler(c, parsed);
    });
  }
}
