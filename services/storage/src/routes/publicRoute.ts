/**
 * `GET /public/:id` — stable redirect for public-visibility files (spec
 * section 7: "public kroz stabilan `/public/:id` redirect, kandidat za CDN
 * keš"). No R2 public-bucket base URL is configured in this environment, so
 * this falls back to a longer-lived presigned URL (documented choice — see
 * PUBLIC_PRESIGN_TTL_SEC in uploadService.ts). If `R2_PUBLIC_BASE_URL` is
 * set, a direct stable URL is issued instead (true CDN-cacheable path).
 */
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { files, fileVersions, objects } from "../db/schema";
import { getDownloadUrl } from "../services/filesService";

export const publicRouter = new Hono();

publicRouter.get("/:id", async (c) => {
  const fileId = c.req.param("id");
  const fileRows = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  const file = fileRows[0];
  if (!file || file.visibility !== "public" || file.deletedAt) {
    return c.json({ error: "Fajl nije pronađen" }, 404);
  }

  const publicBase = process.env.R2_PUBLIC_BASE_URL;
  if (publicBase && file.currentVersionId) {
    const versionRows = await db.select().from(fileVersions).where(eq(fileVersions.id, file.currentVersionId)).limit(1);
    const version = versionRows[0];
    if (version) {
      const objectRows = await db.select().from(objects).where(eq(objects.id, version.objectId)).limit(1);
      const object = objectRows[0];
      if (object) {
        return c.redirect(`${publicBase.replace(/\/$/, "")}/${object.storageKey}`, 302);
      }
    }
  }

  const { url } = await getDownloadUrl(fileId);
  return c.redirect(url, 302);
});
