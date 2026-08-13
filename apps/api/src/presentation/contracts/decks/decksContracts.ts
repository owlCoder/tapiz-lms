import { defineContract, defineContractRouter, type ContractClientTarget } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  acquireDeckLeaseSchema,
  createDeckSchema,
  deckIdParamSchema,
  deckShareParamSchema,
  duplicateDeckSchema,
  moveDeckSchema,
  refreshDeckLeaseSchema,
  releaseDeckLeaseSchema,
  setDeckLockSchema,
  shareDeckSchema,
  subjectIdParamSchema,
  updateDeckSchema,
} from "../../schemas/decks/deckSchemas";
import { bulkArchiveSchema } from "../../schemas/transfer/transferSchemas";
import {
  deckLeaseSchema,
  deckSchema,
  deckShareListSchema,
  deckTreeSchema,
  okResultSchema,
} from "./decksResponses";
import { realtimeTokenSchema } from "../documents/documentsResponses";

/**
 * Every deck contract is `typescript`-only by design. The deck body is a `passthrough()`
 * Tiptap doc nested inside a discriminated union with literal-typed `type` fields — the
 * exact "additionalProperties + nested enum" combination that makes the Kotlin generator
 * emit a malformed double `HashMap<...>()()` superclass (see `documentUpdate`'s comment in
 * documentsContracts.ts and `attendanceManualAdd`). Slides has no Android consumer today,
 * so this costs nothing; revisit only if an Android deck viewer is ever built.
 */
const clients = (): ContractClientTarget[] => ["typescript"];

export const deckTreeContract = defineContract({
  operationId: "deckTree",
  tags: ["decks"],
  method: "get",
  path: "/subject/:subjectId/tree",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: subjectIdParamSchema },
  responses: withErrors({
    200: { json: deckTreeSchema },
  }, [400, 401, 403, 500]),
});

export const deckCreateContract = defineContract({
  operationId: "deckCreate",
  tags: ["decks"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { body: createDeckSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: deckSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deckGetByIdContract = defineContract({
  operationId: "deckGetById",
  tags: ["decks"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { json: deckSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deckUpdateContract = defineContract({
  operationId: "deckUpdate",
  tags: ["decks"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: updateDeckSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: deckSchema },
  }, [400, 401, 403, 404, 409, 423, 500]),
});

export const deckDeleteContract = defineContract({
  operationId: "deckDelete",
  tags: ["decks"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 423, 500]),
});

export const deckDuplicateContract = defineContract({
  operationId: "deckDuplicate",
  tags: ["decks"],
  method: "post",
  path: "/:id/duplicate",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: duplicateDeckSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: deckSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Binary PDF download, same shape as `timetableGetVersionPdf`/`billingPdf`: the browser gets the
 * bytes through the authenticated API, which renders via `tapiz-services/pdf` server-to-server.
 * `typescript`-only for the whole domain's reason plus the binary one — Android downloads PDFs
 * with a hand-written OkHttp call, not the generated Retrofit client.
 */
export const deckExportPdfContract = defineContract({
  operationId: "deckExportPdf",
  tags: ["decks"],
  method: "get",
  path: "/:id/pdf",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { binary: true, contentType: "application/pdf" },
  }, [400, 401, 403, 404, 500]),
});

export const deckMoveContract = defineContract({
  operationId: "deckMove",
  tags: ["decks"],
  method: "post",
  path: "/:id/move",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: moveDeckSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: deckSchema },
  }, [400, 401, 403, 404, 423, 500]),
});

/**
 * Owner-only content freeze. Separate endpoint from `deckUpdate` on purpose: `deckUpdate` is
 * refused outright on a locked deck, so the lock switch cannot live inside the payload it blocks.
 * 423 is the locked-deck refusal, matching `SHEET_LOCKED`'s status in the score sheet domain.
 */
export const deckSetLockContract = defineContract({
  operationId: "deckSetLock",
  tags: ["decks"],
  method: "post",
  path: "/:id/lock",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: setDeckLockSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: deckSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Presence token for the deck's Ably channel.
 *
 * Read access is enough: everyone who may open the deck may see who else is in it, including
 * view-only collaborators. Editing is still gated by the lease. Mirrors
 * `documentRealtimeTokenContract`, and reuses its response schema — the payload is Ably's, not ours.
 */
export const deckRealtimeTokenContract = defineContract({
  operationId: "deckRealtimeToken",
  tags: ["decks"],
  method: "post",
  path: "/:id/realtime-token",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { json: realtimeTokenSchema },
  }, [401, 403, 404, 500]),
});

// --- lease ---

export const deckAcquireLeaseContract = defineContract({
  operationId: "deckAcquireLease",
  tags: ["decks"],
  method: "post",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: acquireDeckLeaseSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: deckLeaseSchema },
  }, [400, 401, 403, 404, 409, 423, 500]),
});

export const deckRefreshLeaseContract = defineContract({
  operationId: "deckRefreshLease",
  tags: ["decks"],
  method: "patch",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: refreshDeckLeaseSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: deckLeaseSchema },
  }, [400, 401, 403, 404, 409, 423, 500]),
});

export const deckReleaseLeaseContract = defineContract({
  operationId: "deckReleaseLease",
  tags: ["decks"],
  method: "delete",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: releaseDeckLeaseSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// --- shares ---

export const deckGetSharesContract = defineContract({
  operationId: "deckGetShares",
  tags: ["decks"],
  method: "get",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { json: deckShareListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deckShareContract = defineContract({
  operationId: "deckShare",
  tags: ["decks"],
  method: "post",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema, body: shareDeckSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deckUnshareContract = defineContract({
  operationId: "deckUnshare",
  tags: ["decks"],
  method: "delete",
  path: "/:id/shares/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckShareParamSchema },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Binary `.tapizdeck` download - the deck plus every image it uses (element images AND slide
 * backgrounds), as one portable ZIP. `typescript`-only for the same reason as the PDF export above.
 */
export const deckExportArchiveContract = defineContract({
  operationId: "deckExportArchive",
  tags: ["decks"],
  method: "get",
  path: "/:id/archive",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckIdParamSchema },
  responses: withErrors({
    200: { binary: true, contentType: "application/zip" },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Bulk `.tapizdeck` download (proposal #181). POST for the same reason as the document variant:
 * the id list does not belong in a query string.
 */
export const deckExportArchiveBulkContract = defineContract({
  operationId: "deckExportArchiveBulk",
  tags: ["decks"],
  method: "post",
  path: "/archive/bulk",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: ["typescript"],
  request: { body: bulkArchiveSchema },
  responses: withErrors({
    200: { binary: true, contentType: "application/zip" },
  }, [400, 401, 403, 404, 500]),
});

export const decksContractManifest = defineContractRouter({
  prefix: "/decks",
  routes: [
    deckExportArchiveContract,
    deckExportArchiveBulkContract,
    deckTreeContract,
    deckCreateContract,
    deckGetByIdContract,
    deckUpdateContract,
    deckDeleteContract,
    deckDuplicateContract,
    deckExportPdfContract,
    deckMoveContract,
    deckSetLockContract,
    deckRealtimeTokenContract,
    deckAcquireLeaseContract,
    deckRefreshLeaseContract,
    deckReleaseLeaseContract,
    deckGetSharesContract,
    deckShareContract,
    deckUnshareContract,
  ],
});
