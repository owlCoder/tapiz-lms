import type { AxiosResponse } from "axios";
import { draftsApi } from "../../client/generatedApi";

export interface DraftContent {
  title?: string;
  body?:  string;
  [key: string]: unknown;
}

export interface DraftDto {
  id:         number;
  entityType: string;
  entityId:   number | null;
  content:    DraftContent;
  updatedAt:  string;
  expiresAt:  string;
}

/**
 * Delegates to the generated `DraftsApi` client (`client/generatedApi.ts`) — RouteContract
 * Phase 5, see `apps/api/MIGRATIONPLAN.md`. Public method names/signatures are unchanged so
 * existing `apps/web` consumers (`useDraftAutosave`, `usePostFormManager`,
 * `useMaterialFormManager`) need no changes; they call `.save`/`.delete` fire-and-forget and
 * never read the response shape. `save` never returns `null` (the contract's 200 response is
 * `draftSchema`, not nullable) and casts only to the hand-written `DraftDto` shape. `get` casts
 * to `DraftDto | null` because the generated client's response type (`DraftGet200Response`,
 * non-nullable) does not reflect that `GET /drafts/:entityType` legitimately returns a `null`
 * body when no draft exists — an openapi-generator limitation with OpenAPI 3.0 `nullable: true`
 * on named object schemas, not a behavior change (the contract's Zod response schema,
 * `draftOrNullSchema`, already models this for `draftGet` only).
 */
export const draftService = {
  list: () => draftsApi.draftList() as unknown as Promise<AxiosResponse<DraftDto[]>>,

  save: (entityType: string, content: DraftContent, entityId?: number | null, subjectId?: number | null) =>
    draftsApi.draftSave({
      entityType: entityType as never,
      entityId: entityId ?? null,
      subjectId: subjectId ?? null,
      content,
    }) as unknown as Promise<AxiosResponse<DraftDto>>,

  get: (entityType: string, entityId?: number | null) =>
    draftsApi.draftGet(entityType, entityId ?? undefined) as unknown as Promise<AxiosResponse<DraftDto | null>>,

  delete: (entityType: string, entityId?: number | null) =>
    draftsApi.draftDelete(entityType, entityId ?? undefined),
};
