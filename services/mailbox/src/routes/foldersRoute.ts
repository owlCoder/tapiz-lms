import { Hono } from "hono";
import { listFoldersQuerySchema } from "../models/folderSchemas";
import { getAccountById } from "../services/accountsService";
import { syncFolders } from "../services/foldersService";
import { respondMailboxError } from "../core/routeErrors";

export const foldersRouter = new Hono();

foldersRouter.get("/", async (c) => {
  const parsed = listFoldersQuerySchema.safeParse({
    accountId: c.req.query("accountId"),
  });
  if (!parsed.success) {
    return c.json({ error: "Invalid query", details: parsed.error.flatten() }, 400);
  }

  const account = await getAccountById(parsed.data.accountId);
  if (!account) {
    return c.json({ error: "NOT_FOUND" }, 404);
  }

  try {
    const folderList = await syncFolders(account);
    return c.json({ folders: folderList });
  } catch (err) {
    return respondMailboxError(c, err);
  }
});
