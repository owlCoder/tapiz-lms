import { eq, and } from "drizzle-orm";
import { getDb } from "../db/client";
import { folders, type Folder, type Account } from "../db/schema";
import { markReauthNeeded } from "./accountsService";
import {
  openImapConnection,
  closeImapConnection,
  classifyImapError,
  MailboxError,
} from "../core/imapConnection";

/**
 * Derives a human-friendly display name from an IMAP path — takes the last
 * path segment after the delimiter. Falls back to the full path if there's
 * no delimiter (e.g. "INBOX").
 */
function displayNameFromPath(path: string, delimiter: string): string {
  if (!delimiter) return path;
  const segments = path.split(delimiter);
  return segments[segments.length - 1] || path;
}

/**
 * Lists mailboxes from IMAP, upserts any new ones into the `folders` table
 * (existing folders keep their current `lastSeenUid` untouched), then
 * returns the full folder list from DB. On auth failure, marks the account
 * as needing reauth and throws a MailboxError with a safe reason.
 */
export async function syncFolders(account: Account): Promise<Folder[]> {
  const db = getDb();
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
    const listed = await client.list();

    const existing = await db
      .select()
      .from(folders)
      .where(eq(folders.accountId, account.id));
    const existingPaths = new Set(existing.map((f) => f.path));

    for (const mailbox of listed) {
      if (existingPaths.has(mailbox.path)) continue;

      await db.insert(folders).values({
        accountId: account.id,
        path: mailbox.path,
        displayName:
          mailbox.name || displayNameFromPath(mailbox.path, mailbox.delimiter),
      });
    }

    return db.select().from(folders).where(eq(folders.accountId, account.id));
  } catch (err) {
    throw new MailboxError(classifyImapError(err));
  } finally {
    await closeImapConnection(client);
  }
}

export async function getFolderById(
  folderId: number,
  accountId: number,
): Promise<Folder | undefined> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.accountId, accountId)));
  return row;
}
