import type { Context } from "hono";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../../../shared/config";
import { truncateIp, describeDevice } from "../../../shared/loginContext";
import type { LoginMethod } from "../../../Domain/models/LoginEvent";
import type { ILoginAnomalyService } from "../../../Domain/services/auth/login/ILoginAnomalyService";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import type { UserRole } from "../../../Domain/types";

const ROLES: readonly string[] = ["student", "assistant", "faculty_manager", "super_admin"];

/**
 * Records a successful sign-in for #159.
 *
 * Identity is read back out of the token that was just issued rather than threaded through
 * `LoginResult`. `LoginResult` carries no user id, and adding one would mean changing the return
 * shape of all four login strategies, the 2FA path and the refresh path for a field only this
 * concern needs. The token is signed by this process microseconds earlier, so verifying it here is
 * cheap and cannot fail for any reason the caller could act on.
 *
 * Awaited, not fire-and-forget: on Vercel the function is frozen as soon as the response is sent,
 * so work started but not awaited is not guaranteed to run. The cost is one insert plus one
 * indexed select on the login path; the alert email is the only slow part, and it is sent only on
 * the rare new-device path.
 */
export async function recordSignIn(
  c: Context,
  service: ILoginAnomalyService | undefined,
  result: LoginResult,
  method: LoginMethod,
): Promise<void> {
  if (!service || !result.token) return;

  let userId: number;
  let role: string;
  let email: string;
  try {
    const decoded = jwt.verify(result.token, JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string") return;
    const sub = decoded.sub;
    userId = typeof sub === "number" ? sub : Number(sub);
    role = String(decoded.role ?? "");
    // Read from the token, not from `LoginResult.email`: that field is optional and is populated
    // only on the 2FA-challenge path, whereas every issued token carries the address.
    email = String(decoded.email ?? "");
    if (!Number.isInteger(userId) || !ROLES.includes(role) || !email) return;
  } catch {
    return;
  }

  await service.recordLogin({
    userId,
    role: role as UserRole,
    email,
    context: {
      ipPrefix: truncateIp(c.req.header("x-forwarded-for") ?? c.req.header("x-real-ip")),
      device: describeDevice(c.req.header("user-agent")),
      method,
    },
  });
}
