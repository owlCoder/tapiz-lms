import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { folders, messages, type Account, type Message } from "../db/schema";
import { markReauthNeeded } from "./accountsService";
import {
  openImapConnection,
  closeImapConnection,
  classifyImapError,
  findSpecialFolder,
  MailboxError,
} from "../core/imapConnection";
import type { FetchMessageObject, MessageStructureObject } from "imapflow";

/**
 * First-sync scope decision: when a folder has never been synced
 * (lastSeenUid === 0), we cap the initial backfill to the most recent 200
 * messages by UID rather than the entire mailbox history. Chosen (instead of
 * a 30-day date search) because it's a single `exists`-based UID range with
 * no extra SEARCH round trip, and it bounds sync cost independent of how
 * bursty a mailbox's send volume is — both matter under Vercel's execution
 * time limit.
 */
const FIRST_SYNC_MESSAGE_CAP = 200;

function hasAttachmentsFromBodyStructure(
  node: MessageStructureObject | undefined,
): boolean {
  if (!node) return false;
  if (
    node.disposition &&
    node.disposition.toLowerCase() === "attachment"
  ) {
    return true;
  }
  if (node.childNodes) {
    return node.childNodes.some((child) => hasAttachmentsFromBodyStructure(child));
  }
  return false;
}

function extractFrom(fetched: FetchMessageObject): {
  fromAddress: string;
  fromName: string | null;
} {
  const from = fetched.envelope?.from?.[0];
  return {
    fromAddress: from?.address ?? "unknown@unknown",
    fromName: from?.name ?? null,
  };
}

export interface SyncResult {
  syncedCount: number;
  lastSeenUid: number;
}

/**
 * Incrementally fetches new messages (UID > folder.lastSeenUid) from IMAP,
 * extracting headers only (no body fetch — see repo-level headers-only cache
 * design). Upserts into `messages`, advances the folder's `lastSeenUid` to
 * the max UID seen. On auth failure, marks the account reauth_needed.
 */
export async function syncMessages(
  account: Account,
  folderId: number,
): Promise<SyncResult> {
  const db = getDb();

  const [folder] = await db
    .select()
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.accountId, account.id)));
  if (!folder) {
    throw new MailboxError("NOT_FOUND", "Folder not found");
  }

  let client;
  try {
    client = await openImapConnection(account);
  } catch (err) {
    const reason = classifyImapError(err);
    if (reason === "AUTH_FAILED") {
      await markReauthNeeded(account.id);
    }
    throw new MailboxError(reason);
  }

  try {
    const lock = await client.getMailboxLock(folder.path);
    let syncedCount = 0;
    let maxUid = folder.lastSeenUid;

    try {
      const isFirstSync = folder.lastSeenUid === 0;
      const mailbox = client.mailbox;
      const uidNext = mailbox ? mailbox.uidNext : undefined;

      // Build the UID range to fetch.
      let range: string;
      if (isFirstSync) {
        if (uidNext && uidNext > 1) {
          const startUid = Math.max(1, uidNext - FIRST_SYNC_MESSAGE_CAP);
          range = `${startUid}:*`;
        } else {
          range = "1:*";
        }
      } else {
        range = `${folder.lastSeenUid + 1}:*`;
      }

      for await (const fetched of client.fetch(
        range,
        {
          uid: true,
          envelope: true,
          flags: true,
          bodyStructure: true,
          internalDate: true,
        },
        { uid: true },
      )) {
        // Guard against the ":*" idiom re-returning the last existing message
        // when there is nothing newer than lastSeenUid.
        if (!isFirstSync && fetched.uid <= folder.lastSeenUid) continue;

        const { fromAddress, fromName } = extractFrom(fetched);
        const flagsArray = fetched.flags ? Array.from(fetched.flags) : [];
        const messageDate = fetched.envelope?.date ?? undefined;

        await db
          .insert(messages)
          .values({
            accountId: account.id,
            folderId: folder.id,
            uid: fetched.uid,
            fromAddress,
            fromName,
            subject: fetched.envelope?.subject ?? null,
            messageDate,
            flags: flagsArray,
            snippet: null,
            hasAttachments: hasAttachmentsFromBodyStructure(fetched.bodyStructure),
          })
          .onDuplicateKeyUpdate({
            set: {
              flags: flagsArray,
              subject: fetched.envelope?.subject ?? null,
            },
          });

        syncedCount += 1;
        if (fetched.uid > maxUid) maxUid = fetched.uid;
      }
    } finally {
      lock.release();
    }

    if (maxUid > folder.lastSeenUid) {
      await db
        .update(folders)
        .set({ lastSeenUid: maxUid })
        .where(eq(folders.id, folder.id));
    }

    return { syncedCount, lastSeenUid: maxUid };
  } catch (err) {
    if (err instanceof MailboxError) throw err;
    throw new MailboxError(classifyImapError(err));
  } finally {
    await closeImapConnection(client);
  }
}

export interface ListMessagesResult {
  messages: Message[];
  page: number;
  pageSize: number;
  total: number;
}

/** Reads from the DB cache only — no IMAP call. Used for the inbox list view. */
export async function listMessages(
  accountId: number,
  folderId: number,
  page: number,
  pageSize: number,
): Promise<ListMessagesResult> {
  const db = getDb();

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(messages)
    .where(and(eq(messages.accountId, accountId), eq(messages.folderId, folderId)));

  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.accountId, accountId), eq(messages.folderId, folderId)))
    .orderBy(desc(messages.messageDate))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { messages: rows, page, pageSize, total: Number(count) };
}

export async function getMessageRow(
  accountId: number,
  folderId: number,
  uid: number,
): Promise<Message | undefined> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(messages)
    .where(
      and(
        eq(messages.accountId, accountId),
        eq(messages.folderId, folderId),
        eq(messages.uid, uid),
      ),
    );
  return row;
}

/** Sets/unsets \Seen and \Flagged via IMAP, then mirrors the change into the cached row. */
export async function setMessageFlags(
  account: Account,
  folderPath: string,
  folderId: number,
  uid: number,
  changes: { seen?: boolean; flagged?: boolean },
): Promise<void> {
  let client;
  try {
    client = await openImapConnection(account);
  } catch (err) {
    const reason = classifyImapError(err);
    if (reason === "AUTH_FAILED") {
      await markReauthNeeded(account.id);
    }
    throw new MailboxError(reason);
  }

  try {
    const lock = await client.getMailboxLock(folderPath);
    let updatedFlags: Set<string> | undefined;
    try {
      const toAdd: string[] = [];
      const toRemove: string[] = [];
      if (changes.seen === true) toAdd.push("\\Seen");
      if (changes.seen === false) toRemove.push("\\Seen");
      if (changes.flagged === true) toAdd.push("\\Flagged");
      if (changes.flagged === false) toRemove.push("\\Flagged");

      if (toAdd.length > 0) {
        await client.messageFlagsAdd(uid, toAdd, { uid: true });
      }
      if (toRemove.length > 0) {
        await client.messageFlagsRemove(uid, toRemove, { uid: true });
      }

      const fetched = await client.fetchOne(String(uid), { flags: true }, { uid: true });
      if (fetched) {
        updatedFlags = fetched.flags;
      }
    } finally {
      lock.release();
    }

    const db = getDb();
    const [row] = await db
      .select()
      .from(messages)
      .where(and(eq(messages.folderId, folderId), eq(messages.uid, uid)));
    if (row) {
      const flagsArray = updatedFlags
        ? Array.from(updatedFlags)
        : mergeFlagsLocally(row.flags ?? [], changes);
      await db
        .update(messages)
        .set({ flags: flagsArray })
        .where(eq(messages.id, row.id));
    }
  } catch (err) {
    if (err instanceof MailboxError) throw err;
    throw new MailboxError(classifyImapError(err));
  } finally {
    await closeImapConnection(client);
  }
}

function mergeFlagsLocally(
  current: string[],
  changes: { seen?: boolean; flagged?: boolean },
): string[] {
  const set = new Set(current);
  if (changes.seen === true) set.add("\\Seen");
  if (changes.seen === false) set.delete("\\Seen");
  if (changes.flagged === true) set.add("\\Flagged");
  if (changes.flagged === false) set.delete("\\Flagged");
  return Array.from(set);
}

/**
 * By default moves the message to a Trash-like folder if one can be
 * identified via IMAP special-use flags; otherwise falls back to a plain
 * IMAP delete + expunge. When `permanent` is true, always hard-deletes
 * (skips the Trash lookup/move entirely) — used for "delete forever" and for
 * deleting a message that's already sitting in Trash. Either way, removes
 * the corresponding row from the local cache.
 *
 * Limitation: special-use detection depends on the server advertising
 * `\Trash` (RFC 6154 SPECIAL-USE) or a `list()` entry named "Trash"/"Deleted
 * Items" — providers that expose neither will fall back to hard delete
 * rather than a soft move-to-trash.
 */
export async function deleteMessage(
  account: Account,
  folderPath: string,
  folderId: number,
  uid: number,
  permanent = false,
): Promise<void> {
  let client;
  try {
    client = await openImapConnection(account);
  } catch (err) {
    const reason = classifyImapError(err);
    if (reason === "AUTH_FAILED") {
      await markReauthNeeded(account.id);
    }
    throw new MailboxError(reason);
  }

  try {
    const lock = await client.getMailboxLock(folderPath);
    try {
      const trashPath = permanent
        ? undefined
        : await findSpecialFolder(client, "\\Trash", ["trash", "deleted items", "deleted"], folderPath);

      if (trashPath) {
        await client.messageMove(uid, trashPath, { uid: true });
      } else {
        await client.messageFlagsAdd(uid, ["\\Deleted"], { uid: true });
        await client.messageDelete(uid, { uid: true });
      }
    } finally {
      lock.release();
    }

    const db = getDb();
    await db
      .delete(messages)
      .where(and(eq(messages.folderId, folderId), eq(messages.uid, uid)));
  } catch (err) {
    if (err instanceof MailboxError) throw err;
    throw new MailboxError(classifyImapError(err));
  } finally {
    await closeImapConnection(client);
  }
}

