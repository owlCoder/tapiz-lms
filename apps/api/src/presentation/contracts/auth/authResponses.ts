import { z } from "zod";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
// Pure Domain constants (no DB/DI imports), so this stays safe for the standalone OpenAPI build.
import { DIGEST_CADENCES } from "../../../Domain/models/DigestCadence";
import { serializeDates } from "../respond";

/**
 * Wire shape is always an ISO string (`Date` fields serialize via `JSON.stringify`/Hono's
 * `c.json`) — `z.date()` cannot be represented in JSON Schema/OpenAPI at all, so the schema
 * stays `z.string()`. `respond()` serializes `Date` instances in the payload to ISO strings
 * before validating against this schema, so handlers can keep passing DTOs with `Date` fields
 * straight through without each one doing `.toISOString()` by hand.
 */
const dateLike = z.string();

/**
 * Mirrors `Domain/dto/auth/LoginResult.ts`, but as a discriminated union of the three shapes
 * the login strategies (`Application/services/auth/login/strategies/*`) actually return — NOT
 * a bag of optional fields, which would let `{}` validate as a "successful" response. Pick the
 * branch by which discriminator field is present; `z.union` (not `oneOf`-via-`anyOf`) ensures
 * a payload must satisfy at least one branch in full.
 */
const loginSuccessSchema = z.object({
  token: z.string(),
  refreshToken: z.string().optional(),
  role: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().optional(),
  createdAt: dateLike.optional(),
  facultyLogoUrl: z.string().nullable().optional(),
});

const loginTwoFactorChallengeSchema = z.object({
  twoFactorRequired: z.literal(true),
  challengeToken: z.string().regex(/^[a-f0-9]{64}$/),
  twoFactorMethod: z.enum(["email", "totp"]),
  email: z.string(),
});

const loginTotpSetupRequiredSchema = z.object({
  requiresTotpSetup: z.literal(true),
  tempToken: z.string(),
  role: z.string(),
});

export const loginResultSchema = z.union([
  loginSuccessSchema,
  loginTwoFactorChallengeSchema,
  loginTotpSetupRequiredSchema,
]);

export type LoginResultPayload = z.infer<typeof loginResultSchema>;

/**
 * `Domain/dto/auth/LoginResult.ts` is an all-optional bag (shared by all 27 legacy-pattern call
 * sites; not narrowed here to limit blast radius — see CLAUDE.md "no multi-domain refactors").
 * This is the contract-boundary seam that actually proves a login strategy's result is one of
 * the three valid shapes before `respond()` sends it — throws (caught by the global error
 * handler as a 500) if a future strategy change produces something that satisfies none of them,
 * which is exactly the gate the bag-of-optionals type could never enforce on its own.
 *
 * Runs before `respond()`, so it must serialize `Date` fields itself — it cannot rely on
 * `respond()`'s own `serializeDates()` step, which only runs after this returns.
 */
export function assertLoginResultShape(value: LoginResult): LoginResultPayload {
  return loginResultSchema.parse(serializeDates(value));
}

/** Mirrors `Domain/dto/common/StudentProfileDto.ts`. */
export const studentProfileSchema = z.object({
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  grupa: z.number().nullable(),
  createdAt: dateLike,
});

/** Mirrors `Domain/dto/common/AssistantProfileDto.ts`. */
export const assistantProfileSchema = z.object({
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  lastLoginAt: dateLike.nullable(),
  createdAt: dateLike,
});

export const assistantEmailPreferencesSchema = z.object({
  sessionSummaryEmailEnabled: z.boolean(),
  /** @deprecated Superseded by `digestCadence` (#71); kept in the response for older clients. */
  weeklyDigestEmailEnabled: z.boolean(),
  digestCadence: z.enum(DIGEST_CADENCES),
});

export const assistantSessionLockSchema = z.object({
  idleLockMinutes: z.int(),
  minMinutes: z.int(),
  maxMinutes: z.int(),
});

/** Students' only email preference today — see `updateStudentEmailPreferencesSchema`. */
export const studentEmailPreferencesSchema = z.object({
  digestCadence: z.enum(DIGEST_CADENCES),
});

/**
 * Mirrors `IAuthService.getAdminProfile`'s `AdminProfileDto` fixed fields. The DTO's TS type has
 * an open-ended `[key: string]: unknown` index signature, but `AuthService.getAdminProfile` only
 * ever populates these four — modeled as a closed object (no `.catchall()`) since `.catchall()`
 * compiles to an unusable `HashMap<String, Any>` supertype in the generated Kotlin model (same
 * codegen trap as the `z.record`/`BigDecimal` issues documented elsewhere in this codebase).
 * `id` is `z.int()`, never `z.number()`, for the same reason.
 */
export const adminProfileSchema = z.object({
  id: z.int(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});

export const twoFAStatusSchema = z.object({
  enabled: z.boolean(),
  method: z.enum(["email", "totp"]),
});

/** A privacy-safe refresh-token rotation family. No token material is ever serialized. */
export const activeSessionSchema = z.object({
  id: z.string().uuid(),
  clientName: z.string().nullable(),
  createdAt: dateLike,
  lastSeenAt: dateLike,
  expiresAt: dateLike,
  isCurrent: z.boolean(),
});
