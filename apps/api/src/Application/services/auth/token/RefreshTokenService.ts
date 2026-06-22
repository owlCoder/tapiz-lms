import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { JWT_REFRESH_EXPIRY, JWT_REFRESH_SECRET, JWT_SECRET } from "../../../../shared/config";

export type RefreshIdentity = {
  userId: number;
  role: "assistant" | "student";
};

const REFRESH_ISSUER = "tapiz-rest-api";
const REFRESH_AUDIENCE = "tapiz-session-refresh";

/** Issues a token that is accepted only by the refresh endpoint, never by API auth middleware. */
export class RefreshTokenService {
  issue(identity: RefreshIdentity): string {
    return jwt.sign(
      { sub: identity.userId, role: identity.role, tokenUse: "refresh" },
      JWT_REFRESH_SECRET,
      {
        algorithm: "HS256",
        audience: REFRESH_AUDIENCE,
        issuer: REFRESH_ISSUER,
        expiresIn: JWT_REFRESH_EXPIRY as jwt.SignOptions["expiresIn"],
        jwtid: randomUUID(),
      },
    );
  }

  issueForAccessToken(accessToken: string, role: RefreshIdentity["role"]): string {
    const payload = jwt.verify(accessToken, JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string") throw new Error("Access token has an invalid payload");
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0 || payload.role !== role || payload.tokenUse === "refresh") {
      throw new Error("Access token is missing a valid session identity");
    }
    return this.issue({ userId, role });
  }

  verify(token: string): RefreshIdentity | null {
    try {
      const payload = jwt.verify(token, JWT_REFRESH_SECRET, {
        algorithms: ["HS256"],
        audience: REFRESH_AUDIENCE,
        issuer: REFRESH_ISSUER,
      });
      if (typeof payload === "string") return null;
      const userId = Number(payload.sub);
      if (!Number.isInteger(userId) || userId <= 0) return null;
      if (payload.tokenUse !== "refresh") return null;
      if (payload.role !== "assistant" && payload.role !== "student") return null;
      return { userId, role: payload.role };
    } catch {
      return null;
    }
  }
}
