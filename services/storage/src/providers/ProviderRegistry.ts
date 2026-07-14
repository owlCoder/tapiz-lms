/**
 * ProviderRegistry — resolves `storage_providers` DB rows into live
 * `StorageProvider` instances. `credentials_ref` on the row is an env var
 * NAME (e.g. "R2_PRIMARY"), never a secret value; this module reads
 * `{REF}_ACCESS_KEY_ID` / `{REF}_SECRET_ACCESS_KEY` from process.env.
 *
 * Small in-memory cache of constructed clients per provider id — provider
 * rows change rarely (admin-only), a short TTL keeps this simple without
 * needing Redis for it (providers aren't one of the four cached things per
 * spec section 10, so this is a local-process cache only, not shared).
 */
import { desc, eq, sql } from "drizzle-orm";
import { db } from "../db/client";
import { providerScopeBindings, storageProviders } from "../db/schema";
import { S3CompatibleProvider } from "./S3CompatibleProvider";
import type { StorageProvider } from "./StorageProvider";
import { decryptCredentials, type ProviderCredentials } from "./credentialCrypto";

const instances = new Map<string, StorageProvider>();

function credentialsFromRef(ref: string): ProviderCredentials {
  const accessKeyId = process.env[`${ref}_ACCESS_KEY_ID`];
  const secretAccessKey = process.env[`${ref}_SECRET_ACCESS_KEY`];
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(`Missing credentials for provider credentials_ref="${ref}"`);
  }
  return { accessKeyId, secretAccessKey };
}

/** Resolves either the Tapiz-owned env-var-ref model or the BYOS encrypted-at-rest model — exactly one is set per row. */
function credentialsForRow(row: { credentialsRef: string | null; credentialsCiphertext: string | null }): ProviderCredentials {
  if (row.credentialsCiphertext) return decryptCredentials(row.credentialsCiphertext);
  if (row.credentialsRef) return credentialsFromRef(row.credentialsRef);
  throw new Error("Storage provider has neither credentials_ref nor credentials_ciphertext set");
}

export async function getProvider(providerId: string): Promise<StorageProvider> {
  const cached = instances.get(providerId);
  if (cached) return cached;

  const rows = await db.select().from(storageProviders).where(eq(storageProviders.id, providerId)).limit(1);
  const row = rows[0];
  if (!row) throw new Error(`Unknown storage provider: ${providerId}`);
  if (!row.bucket) throw new Error(`Storage provider ${providerId} has no bucket configured`);

  const creds = credentialsForRow(row);
  const provider = new S3CompatibleProvider({
    id: row.id,
    endpoint: row.endpoint,
    region: row.region,
    bucket: row.bucket,
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  });
  instances.set(providerId, provider);
  return provider;
}

export async function getDefaultProviderId(): Promise<string> {
  const rows = await db.select().from(storageProviders).where(eq(storageProviders.isDefault, true)).limit(1);
  const row = rows[0];
  if (!row) throw new Error("No default storage provider configured (storage_providers.is_default)");
  return row.id;
}

export async function getDefaultProvider(): Promise<StorageProvider> {
  const id = await getDefaultProviderId();
  return getProvider(id);
}

/**
 * Opt-in BYOS lookup: an institution can bind a scope prefix (e.g.
 * "lms/faculty:42") to their own provider via the admin plane. Matches the
 * LONGEST configured prefix that is itself a prefix of `scope`, so a binding
 * on "lms/faculty:42" also covers "lms/faculty:42/subject:301". No matching
 * row (the default, for every Starter/Pro tenant and any Institution tenant
 * that hasn't configured a bucket) falls back to `getDefaultProviderId()` —
 * behavior is unchanged unless a binding was explicitly created.
 */
export async function getProviderIdForScope(scope: string): Promise<string> {
  const rows = await db
    .select({ scopePrefix: providerScopeBindings.scopePrefix, providerId: providerScopeBindings.providerId })
    .from(providerScopeBindings)
    .where(sql`${scope} LIKE ${providerScopeBindings.scopePrefix} || '%'`)
    .orderBy(desc(sql`length(${providerScopeBindings.scopePrefix})`))
    .limit(1);

  return rows[0]?.providerId ?? (await getDefaultProviderId());
}

/** Test-only / job-runner helper to drop cached clients after credential rotation. */
export function clearProviderCache(): void {
  instances.clear();
}
