import { Hono } from "hono";
import { z } from "zod";
import { initUploadSchema, completeUploadSchema } from "../../schemas/uploadSchemas";
import { initUpload, completeUpload, abortUpload, FileTypeRejectedError, QuotaExceededError } from "../../services/uploadService";
import { ProviderQuotaReachedError, providerQuotaReachedBody } from "../../services/providerUsageService";

export const uploadsRouter = new Hono();

uploadsRouter.post("/", async (c) => {
  const parsed = initUploadSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  }

  try {
    const result = await initUpload(parsed.data);
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof FileTypeRejectedError) {
      return c.json({ error: "FILE_TYPE_NOT_ALLOWED", extension: err.extension, decidedBy: err.decidedBy }, 415);
    }
    if (err instanceof QuotaExceededError) {
      return c.json(
        {
          error: "QUOTA_EXCEEDED",
          violatedScope: err.violatedScope,
          limitBytes: err.limitBytes,
          usedBytes: err.usedBytes,
          requestedBytes: err.requestedBytes,
        },
        413,
      );
    }
    if (err instanceof ProviderQuotaReachedError) {
      return c.json(providerQuotaReachedBody(err), 503);
    }
    console.error("[Storage] uploads init error:", err);
    return c.json({ error: "Greška pri inicijalizaciji upload-a" }, 500);
  }
});

const completeQuerySchema = z.object({
  folder: z.string().optional(),
  visibility: z.enum(["private", "public"]).optional(),
});

uploadsRouter.post("/:sessionId/complete", async (c) => {
  const sessionId = c.req.param("sessionId");
  const bodyParsed = completeUploadSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!bodyParsed.success) {
    return c.json({ error: "Neispravan zahtev", details: bodyParsed.error.flatten() }, 400);
  }
  const query = completeQuerySchema.safeParse({
    folder: c.req.query("folder"),
    visibility: c.req.query("visibility"),
  });

  try {
    const result = await completeUpload(
      sessionId,
      bodyParsed.data,
      query.success ? query.data.folder : undefined,
      query.success ? query.data.visibility : undefined,
    );
    return c.json(result, 201);
  } catch (err) {
    if (err instanceof FileTypeRejectedError) {
      return c.json({ error: "FILE_TYPE_NOT_ALLOWED", extension: err.extension, decidedBy: err.decidedBy }, 415);
    }
    if (err instanceof QuotaExceededError) {
      return c.json(
        {
          error: "QUOTA_EXCEEDED",
          violatedScope: err.violatedScope,
          limitBytes: err.limitBytes,
          usedBytes: err.usedBytes,
          requestedBytes: err.requestedBytes,
        },
        413,
      );
    }
    const message = err instanceof Error ? err.message : "";
    if (message === "SESSION_NOT_FOUND") return c.json({ error: "Sesija nije pronađena" }, 404);
    if (message === "SESSION_NOT_OPEN" || message === "SESSION_EXPIRED") {
      return c.json({ error: "Sesija više nije aktivna" }, 409);
    }
    if (message === "CHECKSUM_MISMATCH") return c.json({ error: "Checksum se ne poklapa" }, 422);
    if (message === "UPLOAD_NOT_FOUND_ON_PROVIDER") {
      return c.json({ error: "Upload nije pronađen kod provajdera" }, 404);
    }
    if (err instanceof ProviderQuotaReachedError) {
      return c.json(providerQuotaReachedBody(err), 503);
    }
    console.error("[Storage] uploads complete error:", err);
    return c.json({ error: "Greška pri finalizaciji upload-a" }, 500);
  }
});

uploadsRouter.delete("/:sessionId", async (c) => {
  const sessionId = c.req.param("sessionId");
  const actor = c.req.header("x-actor") ?? "unknown";
  try {
    await abortUpload(sessionId, actor);
    return c.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "SESSION_NOT_FOUND") return c.json({ error: "Sesija nije pronađena" }, 404);
    console.error("[Storage] uploads abort error:", err);
    return c.json({ error: "Greška pri otkazivanju upload-a" }, 500);
  }
});
