import { z } from "zod";
import { DIGEST_CADENCES } from "../../../Domain/models/DigestCadence";
import { IDLE_LOCK_DISABLED_MINUTES, IDLE_LOCK_MAX_MINUTES, IDLE_LOCK_MIN_MINUTES, isValidIdleLockMinutes } from "../../../Domain/models/IdleLock";

// Shared password rule. bcrypt reads only the first 72 *bytes* and silently ignores the rest, so the
// limit is checked on the UTF-8 length: "ž" or Cyrillic letters take 2 bytes, emoji 4. max(72) stays
// as the character bound advertised in the OpenAPI doc.
export const PASSWORD_MAX_BYTES = 72;
export const passwordSchema = z.string().min(8).max(PASSWORD_MAX_BYTES)
  .refine((v) => Buffer.byteLength(v, "utf8") <= PASSWORD_MAX_BYTES, {
    message: `Lozinka može imati najviše ${PASSWORD_MAX_BYTES} bajta (slova sa kvačicama i ćirilica zauzimaju po 2)`,
  });

export const loginSchema = z.object({
  email: z.string().min(1).email(),
  password: z.string().min(1),
});

export const verify2faSchema = z.object({
  challengeToken: z.string().regex(/^[a-f0-9]{64}$/),
  email: z.string().email(),
  // Either a 6-digit email/TOTP code or a 10-character hex recovery code.
  code: z.string().trim().regex(/^(\d{6}|[0-9A-Fa-f]{10})$/),
});

export const refreshSessionSchema = z.object({
  refreshToken: z.string().trim().min(1).optional(),
});

export const registerStudentSchema = z.object({
  studyProgramId: z.number().int().positive().optional(),
  smer: z.string().min(1).max(10).optional(),
  indexNumber: z.union([z.string().regex(/^\d+$/), z.number().int().positive()]),
  // Browser selects submit their value as text. Coerce it here so a valid enrollment
  // year reaches the account service as a number regardless of the client transport.
  enrollmentYear: z.coerce.number().int().min(2012).max(2100),
  lastName: z.string().min(1).max(50),
  firstName: z.string().min(1).max(50),
  email: z.string().email().refine((email) => /@(.*\.)?(ac\.rs|edu\.rs)$/i.test(email), {
    message: "Email mora završavati na ac.rs ili edu.rs",
  }),
  password: passwordSchema,
  grupa: z.number().int().nullable().optional(),
  universityId: z.number().int().positive().nullable().optional(),
  facultyId: z.number().int().positive().nullable().optional(),
  allowDuplicateIndex: z.boolean().optional(),
}).refine((v) => v.studyProgramId !== undefined || (v.smer !== undefined && v.smer.length > 0), {
  message: "Potrebno je navesti smer ili studyProgramId",
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});

export const confirmPasswordResetSchema = z.object({
  token: z.string().min(1),
  newPassword: passwordSchema,
});

export const updateAssistantProfileSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional().or(z.literal("")),
  universityId: z.number().int().optional(),
  facultyId: z.number().int().optional(),
});

export const updateAssistantEmailPreferencesSchema = z.object({
  sessionSummaryEmailEnabled: z.boolean().optional(),
  /**
   * @deprecated Superseded by `digestCadence` (#71). Still accepted so an older client keeps
   * working; the service maps it onto the cadence so the two never disagree.
   */
  weeklyDigestEmailEnabled: z.boolean().optional(),
  digestCadence: z.enum(DIGEST_CADENCES).optional(),
});

export const updateAssistantSessionLockSchema = z.object({
  idleLockMinutes: z.int().min(IDLE_LOCK_DISABLED_MINUTES).max(IDLE_LOCK_MAX_MINUTES)
    .refine(isValidIdleLockMinutes)
    .meta({
      description: "0 disables the inactivity lock. A timeout is 5 to 480 minutes.",
      not: { minimum: IDLE_LOCK_DISABLED_MINUTES + 1, maximum: IDLE_LOCK_MIN_MINUTES - 1 },
    }),
});

/** Students have exactly one email preference today: how often they want their digest. */
export const updateStudentEmailPreferencesSchema = z.object({
  digestCadence: z.enum(DIGEST_CADENCES).optional(),
});

export const updateStudentProfileSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  grupa: z.number().int().nullable().optional(),
  universityId: z.number().int().optional(),
  facultyId: z.number().int().optional(),
});

export const deactivateSchema = z.object({
  password: z.string().min(1),
});

export const toggle2faSchema = z.object({
  enabled: z.boolean(),
  method: z.enum(["email", "totp"]).optional(),
});

export const totpConfirmSchema = z.object({
  totpCode: z.string().trim().min(6).max(20),
});

export const resetStudentPasswordSchema = z.object({
  studentId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
});

export const qrTokenSchema = z.object({
  token: z.string().min(1),
});

export const qrPollTokenParamSchema = z.object({
  token: z.string().trim().min(1),
});
