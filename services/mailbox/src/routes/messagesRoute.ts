import { Hono } from "hono";
import {
  syncMessagesSchema,
  listMessagesQuerySchema,
  messageRefQuerySchema,
  deleteMessageQuerySchema,
  setFlagsSchema,
} from "../models/messageSchemas";
import { getAccountById } from "../services/accountsService";
import { getFolderById } from "../services/foldersService";
import {
  syncMessages,
  listMessages,
  setMessageFlags,
  deleteMessage,
} from "../services/messagesService";
import { getMessageBody, getMessageAttachment } from "../services/messageContentService";
import { respondMailboxError } from "../core/routeErrors";

export const messagesRouter = new Hono();

messagesRouter.post("/sync", async (c) => {
  const json = await c.req.json().catch(() => null);
  if (json === null) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = syncMessagesSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: "Invalid request body", details: parsed.error.flatten() }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    const result = await syncMessages(account, parsed.data.folderId);
    return c.json(result);
  } catch (err) {
    return respondMailboxError(c, err);
  }
});

messagesRouter.get("/", async (c) => {
  const parsed = listMessagesQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
    folderId: c.req.query("folderId"),
    page: c.req.query("page"),
    pageSize: c.req.query("pageSize"),
  });
  if (!parsed.success) {
    return c.json({ error: "Invalid query", details: parsed.error.flatten() }, 400);
  }

  const result = await listMessages(
    parsed.data.accountId,
    parsed.data.folderId,
    parsed.data.page,
    parsed.data.pageSize,
  );
  return c.json(result);
});

messagesRouter.get("/:uid/body", async (c) => {
  const uid = Number(c.req.param("uid"));
  const parsed = messageRefQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
    folderId: c.req.query("folderId"),
  });
  if (!Number.isInteger(uid) || uid <= 0 || !parsed.success) {
    return c.json({ error: "Invalid request" }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }
  const folder = await getFolderById(parsed.data.folderId, parsed.data.accountId);
  if (!folder) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    const body = await getMessageBody(account, folder.path, uid);
    return c.json(body);
  } catch (err) {
    return respondMailboxError(c, err);
  }
});

messagesRouter.get("/:uid/attachments/:index", async (c) => {
  const uid = Number(c.req.param("uid"));
  const index = Number(c.req.param("index"));
  const parsed = messageRefQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
    folderId: c.req.query("folderId"),
  });
  if (
    !Number.isInteger(uid) ||
    uid <= 0 ||
    !Number.isInteger(index) ||
    index < 0 ||
    !parsed.success
  ) {
    return c.json({ error: "Invalid request" }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }
  const folder = await getFolderById(parsed.data.folderId, parsed.data.accountId);
  if (!folder) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    const attachment = await getMessageAttachment(account, folder.path, uid, index);
    c.header("Content-Type", attachment.contentType);
    c.header(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(attachment.filename)}"`,
    );
    return c.body(new Uint8Array(attachment.content));
  } catch (err) {
    return respondMailboxError(c, err);
  }
});

messagesRouter.patch("/:uid/flags", async (c) => {
  const uid = Number(c.req.param("uid"));
  const parsed = messageRefQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
    folderId: c.req.query("folderId"),
  });
  if (!Number.isInteger(uid) || uid <= 0 || !parsed.success) {
    return c.json({ error: "Invalid request" }, 400);
  }

  const json = await c.req.json().catch(() => null);
  if (json === null) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  const body = setFlagsSchema.safeParse(json);
  if (!body.success) {
    return c.json({ error: "Invalid request body", details: body.error.flatten() }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }
  const folder = await getFolderById(parsed.data.folderId, parsed.data.accountId);
  if (!folder) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    await setMessageFlags(account, folder.path, folder.id, uid, body.data);
    return c.json({ success: true });
  } catch (err) {
    return respondMailboxError(c, err);
  }
});

messagesRouter.delete("/:uid", async (c) => {
  const uid = Number(c.req.param("uid"));
  const parsed = deleteMessageQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
    folderId: c.req.query("folderId"),
    permanent: c.req.query("permanent"),
  });
  if (!Number.isInteger(uid) || uid <= 0 || !parsed.success) {
    return c.json({ error: "Invalid request" }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }
  const folder = await getFolderById(parsed.data.folderId, parsed.data.accountId);
  if (!folder) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    await deleteMessage(account, folder.path, folder.id, uid, parsed.data.permanent);
    return c.body(null, 204);
  } catch (err) {
    return respondMailboxError(c, err);
  }
});
