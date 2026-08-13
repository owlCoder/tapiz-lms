import { Hono } from "hono";
import type { Context } from "hono";
import type { IMailboxServiceClient } from "../../../Domain/ports/IMailboxServiceClient";
import { MailboxServiceError } from "../../../Domain/ports/IMailboxServiceClient";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import {
  mailboxContractManifest,
  mailboxCreateAccountContract,
  mailboxDeleteAccountContract,
  mailboxDeleteMessageContract,
  mailboxGetMessageBodyContract,
  mailboxListAccountsContract,
  mailboxListFoldersContract,
  mailboxListMessagesContract,
  mailboxPresetsContract,
  mailboxSendContract,
  mailboxSetFlagsContract,
  mailboxSyncContract,
  mailboxTestConnectionContract,
} from "../../contracts/mailbox/mailboxContracts";

const STATUS_BY_REASON = {
  AUTH_FAILED: 502,
  CONNECTION_FAILED: 502,
  TIMEOUT: 502,
  NOT_FOUND: 404,
} as const;

/** Maps a relayed mailbox-service failure to a clean HTTP error, never leaking upstream error internals. */
function sendMailboxError(c: Context, err: unknown) {
  if (err instanceof MailboxServiceError) {
    return sendError(c, err.reason, STATUS_BY_REASON[err.reason]);
  }
  return sendError(c, "CONNECTION_FAILED", 502);
}

const OWNERSHIP_CACHE_TTL_SECONDS = 30;

function ownedAccountIdsCacheKey(lmsUserId: string): string {
  return cacheKey("mailbox", "owned-account-ids", lmsUserId);
}

/** Every mailbox route calls `checkAccountOwnership` at least once, and the inbox now
 *  auto-syncs on open + every 60s (see `MailWorkspace`'s auto-sync), so without caching this
 *  every one of those ticks — plus every folders/messages/body/attachment/flags/delete/send
 *  call — pays a full extra round trip to `tapiz-services/mailbox` just to re-fetch the same
 *  account list. Cached per `lmsUserId` for a short TTL via the shared Valkey-backed `getOrSet`
 *  (same abstraction `SubjectBaseService` uses) rather than a bespoke module-level Map — Valkey
 *  is shared across warm serverless instances, so invalidation on create/delete is consistent
 *  everywhere instead of only on the instance that handled the mutation. */
function getOwnedAccountIds(client: IMailboxServiceClient, lmsUserId: string): Promise<number[]> {
  return getOrSet(ownedAccountIdsCacheKey(lmsUserId), OWNERSHIP_CACHE_TTL_SECONDS, async () => {
    const accounts = await client.listAccounts(lmsUserId);
    return accounts.map((a) => a.id);
  });
}

/**
 * Critical security check (see task spec / root CLAUDE.md): every account-scoped operation
 * (folders/sync/messages/body/attachments/flags/delete/send) must verify the given `accountId`
 * actually belongs to the requesting `lmsUserId` BEFORE relaying to the mailbox service —
 * otherwise a client could pass another user's `accountId` and read/send their mail through
 * this relay. Implemented by calling the mailbox service's own `GET /accounts?lmsUserId=` (the
 * same list the account-list screen uses) and checking membership; this is a relay, so there is
 * no local DB to query directly — the mailbox service is the only source of truth for ownership.
 * The membership check itself is short-TTL cached (`getOwnedAccountIds`) to avoid re-fetching
 * the account list on every single mailbox call. Returns `null` when the account belongs to the
 * caller (proceed); otherwise returns the 404 `Response` to return immediately.
 */
async function checkAccountOwnership(
  c: Context,
  client: IMailboxServiceClient,
  lmsUserId: string,
  accountId: number,
): Promise<Response | null> {
  const ids = await getOwnedAccountIds(client, lmsUserId);
  if (ids.includes(accountId)) return null;
  return sendError(c, "NOT_FOUND", 404);
}

export function createMailboxRouter(client: IMailboxServiceClient): Hono {
  const r = new Hono();

  mountContractRouter(r, mailboxContractManifest, {
    mailboxPresets: async (c) => {
      try {
        const presets = await client.getPresets();
        return respond(c, mailboxPresetsContract, 200, { presets });
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxCreateAccount: async (c, { body }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const account = await client.createAccount({ ...body, lmsUserId });
        await invalidate(ownedAccountIdsCacheKey(lmsUserId));
        return respond(c, mailboxCreateAccountContract, 201, { account });
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxListAccounts: async (c) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const accounts = await client.listAccounts(lmsUserId);
        return respond(c, mailboxListAccountsContract, 200, { accounts });
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxDeleteAccount: async (c, { params }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, params.id);
        if (denied) return denied;
        await client.deleteAccount(params.id);
        await invalidate(ownedAccountIdsCacheKey(lmsUserId));
        return respond(c, mailboxDeleteAccountContract, 204, undefined);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxTestConnection: async (c, { body }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        // "accountId" ref form re-tests a saved account — same ownership rule applies.
        if ("accountId" in body) {
          const denied = await checkAccountOwnership(c, client, lmsUserId, body.accountId);
          if (denied) return denied;
        }
        const result = await client.testConnection(body);
        return respond(c, mailboxTestConnectionContract, 200, result);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxListFolders: async (c, { query }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        const folders = await client.listFolders(query.accountId);
        return respond(c, mailboxListFoldersContract, 200, { folders });
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxSync: async (c, { body }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, body.accountId);
        if (denied) return denied;
        const result = await client.syncMessages(body.accountId, body.folderId);
        return respond(c, mailboxSyncContract, 200, result);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxListMessages: async (c, { query }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        const result = await client.listMessages(query.accountId, query.folderId, query.page, query.pageSize);
        return respond(c, mailboxListMessagesContract, 200, result);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxGetMessageBody: async (c, { params, query }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        const result = await client.getMessageBody(query.accountId, query.folderId, params.uid);
        return respond(c, mailboxGetMessageBodyContract, 200, result);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxGetAttachment: async (c, { params, query }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        const attachment = await client.getMessageAttachment(query.accountId, query.folderId, params.uid, params.index);
        // Bypass respond()'s binary descriptor here: it only supports a static per-contract
        // Content-Type (see billingPdf's "application/pdf"), but an email attachment's MIME
        // type is per-request/dynamic — set headers directly and stream the body ourselves.
        // The contract still documents the route shape (200: { binary: true }) for OpenAPI.
        c.header("Content-Type", attachment.contentType);
        c.header(
          "Content-Disposition",
          `attachment; filename="${encodeURIComponent(attachment.filename)}"`,
        );
        return c.body(attachment.body as Uint8Array<ArrayBuffer>, 200);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxSetFlags: async (c, { params, query, body }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        await client.setMessageFlags(query.accountId, query.folderId, params.uid, body);
        return respond(c, mailboxSetFlagsContract, 200, { success: true });
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxDeleteMessage: async (c, { params, query }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, query.accountId);
        if (denied) return denied;
        await client.deleteMessage(query.accountId, query.folderId, params.uid, query.permanent);
        return respond(c, mailboxDeleteMessageContract, 204, undefined);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },

    mailboxSend: async (c, { body }) => {
      const lmsUserId = String(c.get("user").sub);
      try {
        const denied = await checkAccountOwnership(c, client, lmsUserId, body.accountId);
        if (denied) return denied;
        const result = await client.sendMessage(body);
        return respond(c, mailboxSendContract, 200, result);
      } catch (err) {
        return sendMailboxError(c, err);
      }
    },
  });

  return r;
}
