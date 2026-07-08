import { Hono } from "hono";
import { sendMessageSchema } from "../models/sendSchemas";
import { getAccountById } from "../services/accountsService";
import { sendMessage } from "../services/sendService";
import { respondMailboxError } from "../core/routeErrors";

export const sendRouter = new Hono();

sendRouter.post("/", async (c) => {
  const json = await c.req.json().catch(() => null);
  if (json === null) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = sendMessageSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: "Invalid request body", details: parsed.error.flatten() }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    const result = await sendMessage(account, parsed.data);
    return c.json(result);
  } catch (err) {
    return respondMailboxError(c, err);
  }
});
