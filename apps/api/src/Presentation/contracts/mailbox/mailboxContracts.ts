import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createMailboxAccountBodySchema,
  mailboxAccountIdParamSchema,
  mailboxAccountIdQuerySchema,
  mailboxAttachmentParamSchema,
  mailboxDeleteMessageQuerySchema,
  mailboxListMessagesQuerySchema,
  mailboxMessageRefQuerySchema,
  mailboxSendBodySchema,
  mailboxSetFlagsBodySchema,
  mailboxSyncBodySchema,
  mailboxTestConnectionBodySchema,
  mailboxUidParamSchema,
} from "../../schemas/mailboxSchemas";
import {
  mailboxAccountListResultSchema,
  mailboxAccountResultSchema,
  mailboxFolderListResultSchema,
  mailboxMessageBodyResultSchema,
  mailboxMessageListResultSchema,
  mailboxPresetsResultSchema,
  mailboxSendResultSchema,
  mailboxSuccessResultSchema,
  mailboxSyncResultSchema,
  mailboxTestConnectionResultSchema,
} from "./mailboxResponses";

/**
 * `mailbox` domain — thin relay to `tapiz-services/mailbox` (see root CLAUDE.md hub & spokes
 * model, same pattern as `MAIL_SERVICE_URL`/`STORAGE_SERVICE_URL`). Every route requires any
 * authenticated LMS role (like `licenseCurrent` — `ContractSecurity` has no bare
 * "authenticate-only" variant, so all 4 `UserRole`s are listed explicitly): a personal mailbox
 * is not role-gated, only plan-gated via `requiredFeatures: ["mail"]` (Pro tier and above —
 * see `Domain/plan/planCatalog.ts`). `lmsUserId` is always taken from the verified JWT
 * (`c.get("user").sub`), never from the request body/query — see `mailboxRoutes.ts` for the
 * account-ownership check enforced before relaying any account-scoped call.
 */
const ANY_ROLE = ["student", "assistant", "faculty_manager", "super_admin"] as const;

export const mailboxPresetsContract = defineContract({
  operationId: "mailboxPresets",
  tags: ["mailbox"],
  method: "get",
  path: "/presets",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: mailboxPresetsResultSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxCreateAccountContract = defineContract({
  operationId: "mailboxCreateAccount",
  tags: ["mailbox"],
  method: "post",
  path: "/accounts",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { body: createMailboxAccountBodySchema, contentType: "application/json" },
  responses: {
    201: { json: mailboxAccountResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxListAccountsContract = defineContract({
  operationId: "mailboxListAccounts",
  tags: ["mailbox"],
  method: "get",
  path: "/accounts",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: mailboxAccountListResultSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxDeleteAccountContract = defineContract({
  operationId: "mailboxDeleteAccount",
  tags: ["mailbox"],
  method: "delete",
  path: "/accounts/:id",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { params: mailboxAccountIdParamSchema },
  responses: {
    204: { empty: true },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxTestConnectionContract = defineContract({
  operationId: "mailboxTestConnection",
  tags: ["mailbox"],
  method: "post",
  path: "/accounts/test-connection",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { body: mailboxTestConnectionBodySchema, contentType: "application/json" },
  responses: {
    200: { json: mailboxTestConnectionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxListFoldersContract = defineContract({
  operationId: "mailboxListFolders",
  tags: ["mailbox"],
  method: "get",
  path: "/folders",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { query: mailboxAccountIdQuerySchema },
  responses: {
    200: { json: mailboxFolderListResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxSyncContract = defineContract({
  operationId: "mailboxSync",
  tags: ["mailbox"],
  method: "post",
  path: "/sync",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { body: mailboxSyncBodySchema, contentType: "application/json" },
  responses: {
    200: { json: mailboxSyncResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxListMessagesContract = defineContract({
  operationId: "mailboxListMessages",
  tags: ["mailbox"],
  method: "get",
  path: "/messages",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { query: mailboxListMessagesQuerySchema },
  responses: {
    200: { json: mailboxMessageListResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxGetMessageBodyContract = defineContract({
  operationId: "mailboxGetMessageBody",
  tags: ["mailbox"],
  method: "get",
  path: "/messages/:uid/body",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { params: mailboxUidParamSchema, query: mailboxMessageRefQuerySchema },
  responses: {
    200: { json: mailboxMessageBodyResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxGetAttachmentContract = defineContract({
  operationId: "mailboxGetAttachment",
  tags: ["mailbox"],
  method: "get",
  path: "/messages/:uid/attachments/:index",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { params: mailboxAttachmentParamSchema, query: mailboxMessageRefQuerySchema },
  responses: {
    200: { binary: true },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxSetFlagsContract = defineContract({
  operationId: "mailboxSetFlags",
  tags: ["mailbox"],
  method: "patch",
  path: "/messages/:uid/flags",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { params: mailboxUidParamSchema, query: mailboxMessageRefQuerySchema, body: mailboxSetFlagsBodySchema, contentType: "application/json" },
  responses: {
    200: { json: mailboxSuccessResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxDeleteMessageContract = defineContract({
  operationId: "mailboxDeleteMessage",
  tags: ["mailbox"],
  method: "delete",
  path: "/messages/:uid",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { params: mailboxUidParamSchema, query: mailboxDeleteMessageQuerySchema },
  responses: {
    204: { empty: true },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxSendContract = defineContract({
  operationId: "mailboxSend",
  tags: ["mailbox"],
  method: "post",
  path: "/send",
  security: { type: "bearer", roles: [...ANY_ROLE] },
  requiredFeatures: ["mail"],
  clientTargets: ["typescript"],
  request: { body: mailboxSendBodySchema, contentType: "application/json" },
  responses: {
    200: { json: mailboxSendResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
    502: { json: errorEnvelopeSchema },
  },
});

export const mailboxContractManifest = defineContractRouter({
  prefix: "/mailbox",
  routes: [
    mailboxPresetsContract,
    mailboxCreateAccountContract,
    mailboxListAccountsContract,
    mailboxDeleteAccountContract,
    mailboxTestConnectionContract,
    mailboxListFoldersContract,
    mailboxSyncContract,
    mailboxListMessagesContract,
    mailboxGetMessageBodyContract,
    mailboxGetAttachmentContract,
    mailboxSetFlagsContract,
    mailboxDeleteMessageContract,
    mailboxSendContract,
  ],
});
