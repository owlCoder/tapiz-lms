import { eq } from "drizzle-orm";
import { getDb } from "../db/client";
import { accounts, type Account } from "../db/schema";
import {
  encryptStoredCredentials,
  decryptStoredCredentials,
} from "../core/crypto";
import type { CreateAccountInput } from "../models/accountSchemas";

/** Public account shape — never includes `credentialsEnc`. */
export type PublicAccount = Omit<Account, "credentialsEnc">;

function toPublicAccount(account: Account): PublicAccount {
  const { credentialsEnc, ...rest } = account;
  return rest;
}

export async function createAccount(
  input: CreateAccountInput,
  credKey: Buffer,
): Promise<PublicAccount> {
  const db = getDb();

  const credentialsEnc = encryptStoredCredentials(
    {
      imapPassword: input.imapPassword,
      smtpPassword: input.smtpPassword,
    },
    credKey,
  );

  const [result] = await db.insert(accounts).values({
    lmsUserId: input.lmsUserId,
    email: input.email,
    displayName: input.displayName,
    imapHost: input.imapHost,
    imapPort: input.imapPort,
    imapSecurity: input.imapSecurity,
    smtpHost: input.smtpHost,
    smtpPort: input.smtpPort,
    smtpSecurity: input.smtpSecurity,
    username: input.username,
    credentialsEnc,
  });

  const insertedId = result.insertId;
  const [created] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, insertedId));

  return toPublicAccount(created);
}

export async function listAccountsForUser(
  lmsUserId: string,
): Promise<PublicAccount[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.lmsUserId, lmsUserId));

  return rows.map(toPublicAccount);
}

export async function getAccountById(
  accountId: number,
): Promise<Account | undefined> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, accountId));
  return row;
}

/**
 * Hard-deletes the account row. Cascades to folders/messages via FK —
 * this is the "credential deletion = hard delete, immediately" requirement.
 * Returns true if a row was deleted.
 */
export async function deleteAccount(accountId: number): Promise<boolean> {
  const db = getDb();
  const [result] = await db
    .delete(accounts)
    .where(eq(accounts.id, accountId));
  return result.affectedRows > 0;
}

export async function getDecryptedCredentials(
  account: Account,
  credKey: Buffer,
) {
  return decryptStoredCredentials(account.credentialsEnc, credKey);
}

/**
 * Marks an account as needing re-authentication. Not called by anything in
 * this agent's scope — agent 2's sync logic calls this when it hits an IMAP
 * auth failure, so accounts route to `reauth_needed` instead of silently
 * retrying with stale/bad credentials.
 */
export async function markReauthNeeded(accountId: number): Promise<void> {
  const db = getDb();
  await db
    .update(accounts)
    .set({ status: "reauth_needed" })
    .where(eq(accounts.id, accountId));
}
