import jwt from "jsonwebtoken";
import type { ISessionRevocationStore } from "../../Domain/ports/ISessionRevocationStore";
import type { UserRole } from "../../Domain/types";
import { cacheKey } from "../../shared/cacheKey";
import { JWT_EXPIRY } from "../../shared/config";
import { getAppLogger } from "../logging/appLogger";
import { getReadyValkeyClient } from "./valkeyClient";

const revokedFamilyKey = (userId: number, role: UserRole, familyId: string) =>
  cacheKey("auth", "revoked-family", role, userId, familyId);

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

export const valkeySessionRevocationStore: ISessionRevocationStore = {
  async isRevoked(userId, role, familyId) {
    const valkey = await getReadyValkeyClient();
    return (await valkey.exists(revokedFamilyKey(userId, role, familyId))) === 1;
  },

  async markRevoked(userId, role, familyId) {
    const key = revokedFamilyKey(userId, role, familyId);
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const valkey = await getReadyValkeyClient();
        await valkey.set(key, "1", "EX", MARKER_TTL_S);
        return;
      } catch (e) {
        if (attempt === 2) {
          // Other instances will keep accepting this family's access tokens until they expire.
          getAppLogger().error("[sessionRevocationCache] failed to publish revoked session family", { userId, role, familyId, error: e });
        }
      }
    }
  },
};
