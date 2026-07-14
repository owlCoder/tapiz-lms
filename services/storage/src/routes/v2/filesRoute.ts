import { Hono } from "hono";
import { z } from "zod";
import { listFilesQuerySchema, patchFileSchema } from "../../schemas/uploadSchemas";
import {
  listFiles,
  getFileMetadata,
  patchFile,
  getDownloadUrl,
  getFileContentStream,
  hardDeleteFile,
  listVersions,
  restoreVersion,
  FileNotFoundError,
  LegalHoldError,
} from "../../services/filesService";
import { createNewVersion } from "../../services/versionService";
import { directUpload } from "../../services/directUploadService";
import { FileTypeRejectedError, QuotaExceededError } from "../../services/uploadService";
import { ProviderQuotaReachedError, providerQuotaReachedBody } from "../../services/providerUsageService";

export const filesRouter = new Hono();

// POST /api/v2/files — direct fallback upload (small files / service-to-service)
filesRouter.post("/", async (c) => {
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Neispravan multipart/form-data zahtev" }, 400);
  }

  const fileField = form.get("file");
  const scope = form.get("scope");
  const actor = form.get("actor");
  const folder = form.get("folder");
  const visibility = form.get("visibility");

  if (!fileField || typeof fileField === "string") {
    return c.json({ error: "Polje 'file' je obavezno i mora biti fajl" }, 400);
  }
  if (typeof scope !== "string" || !scope.trim()) {
    return c.json({ error: "Polje 'scope' je obavezno" }, 400);
  }
  if (typeof actor !== "string" || !actor.trim()) {
    return c.json({ error: "Polje 'actor' je obavezno" }, 400);
  }

  const file = fileField as File;
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await directUpload({
      scope,
      folder: typeof folder === "string" ? folder : undefined,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      buffer,
      actor,
      visibility: visibility === "public" ? "public" : "private",
    });
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof FileTypeRejectedError) {
      return c.json({ error: "FILE_TYPE_NOT_ALLOWED", extension: err.extension, decidedBy: err.decidedBy }, 415);
    }
    if (err instanceof QuotaExceededError) {
      return c.json(
        { error: "QUOTA_EXCEEDED", violatedScope: err.violatedScope, limitBytes: err.limitBytes, usedBytes: err.usedBytes, requestedBytes: err.requestedBytes },
        413,
      );
    }
    if (err instanceof ProviderQuotaReachedError) {
      return c.json(providerQuotaReachedBody(err), 503);
    }
    console.error("[Storage] direct upload error:", err);
    return c.json({ error: "Greška pri upload-u fajla" }, 500);
  }
});

filesRouter.get("/", async (c) => {
  const parsed = listFilesQuerySchema.safeParse({
    scope: c.req.query("scope"),
    folder: c.req.query("folder"),
    tag: c.req.query("tag"),
    q: c.req.query("q"),
    deleted: c.req.query("deleted"),
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit"),
  });
  if (!parsed.success) {
    return c.json({ error: "Neispravan upit", details: parsed.error.flatten() }, 400);
  }
  const result = await listFiles(parsed.data);
  return c.json(result);
});

// `scope` is required on every `/:id` route below — it's the caller's claimed
// tenant boundary (see filesService.ts's scopeMatches doc comment). The data
// plane authenticates with one secret shared across all tenants, so this is
// the only per-request check that a caller can't reach a file outside its
// own scope by fileId alone.
filesRouter.get("/:id", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  try {
    const file = await getFileMetadata(c.req.param("id"), scope);
    return c.json(file);
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    console.error("[Storage] get file error:", err);
    return c.json({ error: "Greška pri čitanju fajla" }, 500);
  }
});

filesRouter.patch("/:id", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  const parsed = patchFileSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const actor = c.req.header("x-actor") ?? "unknown";
  try {
    const file = await patchFile(c.req.param("id"), actor, parsed.data, scope);
    return c.json(file);
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    console.error("[Storage] patch file error:", err);
    return c.json({ error: "Greška pri izmeni fajla" }, 500);
  }
});

filesRouter.get("/:id/download-url", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  try {
    const result = await getDownloadUrl(c.req.param("id"), scope);
    return c.json(result);
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    if (err instanceof ProviderQuotaReachedError) return c.json(providerQuotaReachedBody(err), 503);
    console.error("[Storage] download-url error:", err);
    return c.json({ error: "Greška pri dobijanju download linka" }, 500);
  }
});

filesRouter.get("/:id/content", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  try {
    const result = await getFileContentStream(c.req.param("id"), scope, c.req.header("if-none-match"));
    const headers = new Headers();
    headers.set("ETag", `"${result.etag}"`);
    headers.set("Cache-Control", "private, max-age=3600");
    if (result.notModified) {
      return new Response(null, { status: 304, headers });
    }
    headers.set("Content-Type", result.contentType ?? result.file.mimeType ?? "application/octet-stream");
    headers.set("Content-Disposition", `attachment; filename="${result.file.name.replace(/"/g, "")}"`);
    if (result.contentLength) headers.set("Content-Length", String(result.contentLength));
    return new Response(result.body as BodyInit, { status: 200, headers });
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    if (err instanceof ProviderQuotaReachedError) return c.json(providerQuotaReachedBody(err), 503);
    console.error("[Storage] content proxy error:", err);
    return c.json({ error: "Greška pri preuzimanju fajla" }, 500);
  }
});

filesRouter.post("/:id/versions", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Neispravan multipart/form-data zahtev" }, 400);
  }
  const fileField = form.get("file");
  const actor = form.get("actor");
  if (!fileField || typeof fileField === "string") {
    return c.json({ error: "Polje 'file' je obavezno i mora biti fajl" }, 400);
  }
  if (typeof actor !== "string" || !actor.trim()) {
    return c.json({ error: "Polje 'actor' je obavezno" }, 400);
  }
  const file = fileField as File;
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await createNewVersion(c.req.param("id"), buffer, file.type || "application/octet-stream", actor, scope);
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    const typed = err as Error & { extension?: string; decidedBy?: string; violatedScope?: string; limitBytes?: number; usedBytes?: number; requestedBytes?: number };
    if (typed.message === "FILE_TYPE_NOT_ALLOWED") {
      return c.json({ error: "FILE_TYPE_NOT_ALLOWED", extension: typed.extension, decidedBy: typed.decidedBy }, 415);
    }
    if (typed.message === "QUOTA_EXCEEDED") {
      return c.json({ error: "QUOTA_EXCEEDED", violatedScope: typed.violatedScope, limitBytes: typed.limitBytes, usedBytes: typed.usedBytes, requestedBytes: typed.requestedBytes }, 413);
    }
    console.error("[Storage] new version error:", err);
    return c.json({ error: "Greška pri kreiranju verzije" }, 500);
  }
});

filesRouter.get("/:id/versions", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  try {
    const versions = await listVersions(c.req.param("id"), scope);
    return c.json({ items: versions });
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    console.error("[Storage] list versions error:", err);
    return c.json({ error: "Greška pri čitanju verzija" }, 500);
  }
});

filesRouter.post("/:id/versions/:vid/restore", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  const actor = c.req.header("x-actor") ?? "unknown";
  try {
    await restoreVersion(c.req.param("id"), c.req.param("vid"), actor, scope);
    return c.json({ success: true });
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Verzija nije pronađena" }, 404);
    console.error("[Storage] restore version error:", err);
    return c.json({ error: "Greška pri vraćanju verzije" }, 500);
  }
});

// No trash bin, ever — a user-initiated delete is permanent immediately.
// (Retention: files also auto-expire after DEFAULT_PURGE_AFTER_DAYS from
// upload regardless of whether anyone deleted them — see jobsService's
// expire_after_days lifecycle handling, which now hard-deletes directly.)
filesRouter.delete("/:id", async (c) => {
  const scope = c.req.query("scope");
  if (!scope) return c.json({ error: "Query parametar 'scope' je obavezan" }, 400);
  const actor = c.req.header("x-actor") ?? "unknown";

  try {
    await hardDeleteFile(c.req.param("id"), actor, scope);
    return c.json({ success: true });
  } catch (err) {
    if (err instanceof FileNotFoundError) return c.json({ error: "Fajl nije pronađen" }, 404);
    if (err instanceof LegalHoldError) return c.json({ error: "Fajl je pod pravnim zadržavanjem (legal hold)" }, 423);
    console.error("[Storage] delete file error:", err);
    return c.json({ error: "Greška pri brisanju fajla" }, 500);
  }
});
