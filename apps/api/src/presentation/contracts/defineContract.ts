import type { ZodTypeAny, z } from "zod";
import type { UserRole } from "../../Domain/types";
import type { FeatureKey } from "../../Domain/types";

export type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export type ContractSecurity =
  | { type: "none" }
  | { type: "optionalBearer" }
  | { type: "bearer"; roles: UserRole[] }
  | { type: "basic" }
  | { type: "requiredHeader"; name: string; value?: string }
  | { type: "apiKey"; scope: string };

export type ContractClientTarget = "typescript" | "android";

export interface ContractRequest {
  body?: ZodTypeAny;
  contentType?: "application/json" | "multipart/form-data" | "application/x-www-form-urlencoded";
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  headers?: ZodTypeAny;
  cookies?: ZodTypeAny;
}

export type ContractResponseDescriptor =
  | { json: ZodTypeAny }
  | { binary: true; contentType?: string }
  | { stream: true; contentType?: string }
  | { html: true }
  | { redirect: true }
  | { headers: ZodTypeAny; contentType?: string }
  | { empty: true };

export type ContractResponses = Record<number, ContractResponseDescriptor>;

export interface RouteContract<
  TOperationId extends string = string,
  TRequest extends ContractRequest = ContractRequest,
  TResponses extends ContractResponses = ContractResponses,
> {
  operationId: TOperationId;
  tags: string[];
  method: HttpMethod;
  path: string;
  security: ContractSecurity;
  requiredFeatures: FeatureKey[];
  clientTargets: ContractClientTarget[];
  request: TRequest;
  responses: TResponses;
}

export function defineContract<
  TOperationId extends string,
  TRequest extends ContractRequest,
  TResponses extends ContractResponses,
>(contract: RouteContract<TOperationId, TRequest, TResponses>): RouteContract<TOperationId, TRequest, TResponses> {
  return contract;
}

export interface ContractManifest<TRoutes extends readonly RouteContract[] = readonly RouteContract[]> {
  prefix: string;
  routes: TRoutes;
}

export function defineContractRouter<TRoutes extends readonly RouteContract[]>(
  manifest: ContractManifest<TRoutes>,
): ContractManifest<TRoutes> {
  return manifest;
}

export type OperationIdOf<M extends ContractManifest> = M["routes"][number]["operationId"];

export type ContractByOperationId<M extends ContractManifest, Id extends OperationIdOf<M>> = Extract<
  M["routes"][number],
  { operationId: Id }
>;

type InferBody<R extends ContractRequest> = R["body"] extends ZodTypeAny ? z.infer<R["body"]> : undefined;
type InferParams<R extends ContractRequest> = R["params"] extends ZodTypeAny ? z.infer<R["params"]> : undefined;
type InferQuery<R extends ContractRequest> = R["query"] extends ZodTypeAny ? z.infer<R["query"]> : undefined;
type InferHeaders<R extends ContractRequest> = R["headers"] extends ZodTypeAny ? z.infer<R["headers"]> : undefined;
type InferCookies<R extends ContractRequest> = R["cookies"] extends ZodTypeAny ? z.infer<R["cookies"]> : undefined;

export interface ParsedRequest<R extends ContractRequest> {
  body: InferBody<R>;
  params: InferParams<R>;
  query: InferQuery<R>;
  headers: InferHeaders<R>;
  cookies: InferCookies<R>;
}

export type ContractHandlers<M extends ContractManifest> = {
  [Id in OperationIdOf<M>]: ContractHandler<ContractByOperationId<M, Id>>;
};

// biome-ignore lint: handler signature is intentionally generic per contract
export type ContractHandler<C extends RouteContract> = (
  c: import("hono").Context,
  parsed: ParsedRequest<C["request"]>,
) => Promise<Response> | Response;
