import jwt from "jsonwebtoken";
import { RevocationStoreUntrustedError, type ISessionRevocationStore } from "../../Domain/ports/ISessionRevocationStore";
import type { UserRole } from "../../Domain/types";
import { cacheKey } from "../../shared/cacheKey";
import { JWT_EXPIRY } from "../../shared/config";
import { getAppLogger } from "../logging/appLogger";
import { getReadyValkeyClient } from "./valkeyClient";

const revokedFamilyKey = (userId: number, role: UserRole, familyId: string) =>
  cacheKey("auth", "revoked-family", role, userId, familyId);

/**
 * Trust protocol. "No marker" means "not revoked" only while TRUST_KEY equals GENERATION_KEY.
 * A failed marker publish increments the generation, which untrusts the store on every instance
 * at once; a rebuild republishes all markers from the database and then stores the generation it
 * read before querying, so a publish that fails mid-rebuild still leaves the store untrusted.
 * A fresh or wiped Valkey has no trust key and is therefore untrusted until the first rebuild.
 */
const TRUST_KEY = cacheKey("auth", "revocation-trust");
const GENERATION_KEY = cacheKey("auth", "revocation-generation");
const RESTORE_LOCK_KEY = cacheKey("auth", "revocation-restore-lock");
const RESTORE_LOCK_TTL_S = 60;
const TRUST_TTL_S = 7 * 24 * 3600;
const PUBLISH_RETRY_DELAYS_MS = [0, 150, 600];

/**
 * A marker only has to outlive the access tokens already issued for the family; after that the
 * JWT itself is expired. JWT_EXPIRY is a jsonwebtoken duration ("8h", "15m", ...), so it is
 * resolved the same way the access token signer resolves it instead of being re-parsed here.
 */
function markerTtlSeconds(): number {
  const probe = jwt.decode(jwt.sign({}, "ttl-probe", { expiresIn: JWT_EXPIRY as jwt.SignOptions["expiresIn"] }));
  const lifetime = probe && typeof probe !== "string" && probe.exp && probe.iat ? probe.exp - probe.iat : 8 * 3600;
  return lifetime + 300;
}

const MARKER_TTL_S = markerTtlSeconds();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const valkeySessionRevocationStore: ISessionRevocationStore = {
  markerWindowSeconds: MARKER_TTL_S,

  async isRevoked(userId, role, familyId) {
    const valkey = await getReadyValkeyClient();
    // One round-trip: the marker plus the two keys that say whether its absence can be believed.
    const [marker, trust, generation] = await valkey.mget(revokedFamilyKey(userId, role, familyId), TRUST_KEY, GENERATION_KEY);
    if (marker !== null) return true;
    if (trust === null || trust !== (generation ?? "0")) throw new RevocationStoreUntrustedError();
    return false;
  },

  async markRevoked(userId, role, familyId) {
    const key = revokedFamilyKey(userId, role, familyId);
    let lastError: unknown;
    for (const delay of PUBLISH_RETRY_DELAYS_MS) {
      if (delay) await sleep(delay);
      try {
        const valkey = await getReadyValkeyClient();
        await valkey.set(key, "1", "EX", MARKER_TTL_S);
        return;
      } catch (e) {
        lastError = e;
      }
    }
    try {
      // The marker is missing, so "no marker" is no longer evidence of anything: untrust the store
      // everywhere until a rebuild has republished this family from the database.
      const valkey = await getReadyValkeyClient();
      await valkey.incr(GENERATION_KEY);
      getAppLogger().warn("[sessionRevocationCache] marker publish failed; revocation checks use the DB until the next rebuild", { userId, role, familyId, error: lastError });
    } catch (e) {
      // Valkey is unreachable from here. The scheduled rebuild (POST /auth/revocations/reconcile)
      // republishes this family from the database and bounds how long the gap can last.
      getAppLogger().error("[sessionRevocationCache] failed to publish revoked session family", { userId, role, familyId, error: e });
    }
  },

  async beginRestore() {
    const valkey = await getReadyValkeyClient();
    const locked = await valkey.set(RESTORE_LOCK_KEY, "1", "EX", RESTORE_LOCK_TTL_S, "NX");
    if (!locked) return null;
    return (await valkey.get(GENERATION_KEY)) ?? "0";
  },

  async restore(families, fence) {
    const valkey = await getReadyValkeyClient();
    const now = Date.now();
    const pipeline = valkey.pipeline();
    for (const family of families) {
      const remaining = MARKER_TTL_S - Math.floor((now - family.revokedAt.getTime()) / 1000);
      if (remaining > 0) pipeline.set(revokedFamilyKey(family.userId, family.role, family.familyId), "1", "EX", remaining);
    }
    pipeline.set(TRUST_KEY, fence, "EX", TRUST_TTL_S);
    pipeline.del(RESTORE_LOCK_KEY);
    const results = await pipeline.exec();
    const failed = results?.find(([error]) => error);
    if (failed) {
      // A marker write failed: do not leave the trust key claiming the set is complete.
      await valkey.del(TRUST_KEY).catch(() => {});
      throw failed[0];
    }
  },
};
