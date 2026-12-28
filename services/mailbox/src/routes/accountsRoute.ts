import { Hono } from "hono";
import {
  createAccountSchema,
  listAccountsQuerySchema,
  testConnectionSchema,
  isAccountIdRef,
} from "../models/accountSchemas";
import {
  createAccount,
  listAccountsForUser,
  getAccountById,
  deleteAccount,
  getDecryptedCredentials,
} from "../services/accountsService";
import { testConnection } from "../services/connectionTestService";
import { getCredKey } from "../core/credKey";
import { testConnectionRateLimiter } from "../middleware/rateLimiter";

export const accountsRouter = new Hono();

accountsRouter.post("/", async (c) => {
  const json = await c.req.json().catch(() => null);
  if (json === null) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = createAccountSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: "Invalid request body", details: parsed.error.flatten() }, 400);
  }

  const account = await createAccount(parsed.data, getCredKey());
  return c.json({ account }, 201);
});

accountsRouter.get("/", async (c) => {
  const parsed = listAccountsQuerySchema.safeParse({
    lmsUserId: c.req.query("lmsUserId"),
  });
  if (!parsed.success) {
    return c.json({ error: "Invalid query", details: parsed.error.flatten() }, 400);
  }

  const accountsForUser = await listAccountsForUser(parsed.data.lmsUserId);
  return c.json({ accounts: accountsForUser });
});

accountsRouter.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid account id" }, 400);
  }

  const deleted = await deleteAccount(id);
  if (!deleted) {
    return c.json({ error: "Account not found" }, 404);
  }

  return c.body(null, 204);
});

accountsRouter.post(
  "/test-connection",
  testConnectionRateLimiter,
  async (c) => {
    const json = await c.req.json().catch(() => null);
    if (json === null) {
      return c.json({ error: "Invalid JSON body" }, 400);
    }

    const parsed = testConnectionSchema.safeParse(json);
    if (!parsed.success) {
      return c.json({ error: "Invalid request body", details: parsed.error.flatten() }, 400);
    }

    if (isAccountIdRef(parsed.data)) {
      const account = await getAccountById(parsed.data.accountId);
      if (!account) {
        return c.json({ error: "Account not found" }, 404);
      }

      const creds = await getDecryptedCredentials(account, getCredKey());
      const result = await testConnection({
        imapHost: account.imapHost,
        imapPort: account.imapPort,
        imapSecurity: account.imapSecurity,
        smtpHost: account.smtpHost,
        smtpPort: account.smtpPort,
        smtpSecurity: account.smtpSecurity,
        username: account.username,
        imapPassword: creds.imapPassword,
        smtpPassword: creds.smtpPassword,
      });
      return c.json(result);
    }

    const result = await testConnection(parsed.data);
    return c.json(result);
  },
);
