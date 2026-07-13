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
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { storageProviders } from "../db/schema";
import { S3CompatibleProvider } from "./S3CompatibleProvider";
import type { StorageProvider } from "./StorageProvider";

const instances = new Map<string, StorageProvider>();

function credentialsFor(ref: string): { accessKeyId: string; secretAccessKey: string } {
  const accessKeyId = process.env[`${ref}_ACCESS_KEY_ID`];
  const secretAccessKey = process.env[`${ref}_SECRET_ACCESS_KEY`];
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(`Missing credentials for provider credentials_ref="${ref}"`);
  }
  return { accessKeyId, secretAccessKey };
}

export async function getProvider(providerId: string): Promise<StorageProvider> {
  const cached = instances.get(providerId);
  if (cached) return cached;

  const rows = await db.select().from(storageProviders).where(eq(storageProviders.id, providerId)).limit(1);
  const row = rows[0];
  if (!row) throw new Error(`Unknown storage provider: ${providerId}`);
  if (!row.bucket) throw new Error(`Storage provider ${providerId} has no bucket configured`);

  const creds = credentialsFor(row.credentialsRef);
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

/** Test-only / job-runner helper to drop cached clients after credential rotation. */
export function clearProviderCache(): void {
  instances.clear();
}
