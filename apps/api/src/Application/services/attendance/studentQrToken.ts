import jwt from "jsonwebtoken";
import { z } from "zod";
import { JWT_SECRET } from "../../../shared/config";

/**
 * Short-lived, self-contained identity token embedded in a student's personal "Moj QR" code.
 * Signed with the app JWT secret but deliberately NOT a session token: it carries a `purpose`
 * claim (checked on verify) and no `role`, so the auth middleware's payload shape check rejects
 * it as a bearer token, and `verifyStudentQrToken` rejects regular access tokens (no `purpose`).
 * Issuing and verifying are pure (no DB/cache) — safe on hot paths.
 */
export const STUDENT_QR_TOKEN_TTL_S = 120;

const STUDENT_QR_PURPOSE = "student-qr";

const studentQrPayloadShape = z.object({
  sub: z.number(),
  purpose: z.literal(STUDENT_QR_PURPOSE),
  firstName: z.string(),
  lastName: z.string(),
});

export interface StudentQrClaims {
  studentId: number;
  firstName: string;
  lastName: string;
}

export function issueStudentQrToken(claims: StudentQrClaims): { token: string; expiresIn: number } {
  const token = jwt.sign(
    { sub: claims.studentId, purpose: STUDENT_QR_PURPOSE, firstName: claims.firstName, lastName: claims.lastName },
    JWT_SECRET,
    { expiresIn: STUDENT_QR_TOKEN_TTL_S },
  );
  return { token, expiresIn: STUDENT_QR_TOKEN_TTL_S };
}

export type StudentQrVerification =
  | { ok: true; claims: StudentQrClaims }
  | { ok: false; reason: "expired" | "invalid" };

export function verifyStudentQrToken(token: string): StudentQrVerification {
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  } catch (e) {
    return { ok: false, reason: e instanceof jwt.TokenExpiredError ? "expired" : "invalid" };
  }
  const parsed = studentQrPayloadShape.safeParse(decoded);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  return {
    ok: true,
    claims: { studentId: parsed.data.sub, firstName: parsed.data.firstName, lastName: parsed.data.lastName },
  };
}
