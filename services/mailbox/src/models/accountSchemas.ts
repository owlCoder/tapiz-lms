import { z } from "zod";

export const mailSecuritySchema = z.enum(["SSL_TLS", "STARTTLS", "NONE"]);

/**
 * Shared connection-parameter fields for both "create account" and
 * "test connection with fresh params" requests.
 */
const connectionParamsSchema = z.object({
  imapHost: z.string().min(1).max(255),
  imapPort: z.number().int().min(1).max(65535),
  imapSecurity: mailSecuritySchema,
  smtpHost: z.string().min(1).max(255),
  smtpPort: z.number().int().min(1).max(65535),
  smtpSecurity: mailSecuritySchema,
  username: z.string().min(1).max(320),
  imapPassword: z.string().min(1),
  smtpPassword: z.string().min(1).optional(),
});

export const createAccountSchema = connectionParamsSchema.extend({
  lmsUserId: z.string().min(1).max(191),
  email: z.string().email().max(320),
  displayName: z.string().max(191).optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export const listAccountsQuerySchema = z.object({
  lmsUserId: z.string().min(1).max(191),
});

export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;

/**
 * Test-connection accepts EITHER full connection params (to test before
 * saving) OR a reference to an existing saved account (to re-verify it).
 */
export const testConnectionSchema = z.union([
  connectionParamsSchema,
  z.object({ accountId: z.number().int().positive() }),
]);

export type TestConnectionInput = z.infer<typeof testConnectionSchema>;

export function isAccountIdRef(
  input: TestConnectionInput,
): input is { accountId: number } {
  return "accountId" in input;
}
