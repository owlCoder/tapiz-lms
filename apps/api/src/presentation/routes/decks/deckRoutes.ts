import { Hono } from "hono";
import type { IDeckService } from "../../../Domain/services/decks/IDeckService";
import type { DeckPdfClient } from "../../../Application/services/decks/DeckPdfClient";
import type { InlineImageService } from "../../../Application/services/media/InlineImageService";
import type { RealtimeTokenService } from "../../../Application/services/realtime/RealtimeTokenService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { parseParams, checkInlineImageSize, isUuid } from "../../middleware/validate";
import { deckIdParamSchema } from "../../schemas/decks/deckSchemas";
import {
  deckAcquireLeaseContract,
  deckCreateContract,
  deckDeleteContract,
  deckDuplicateContract,
  deckExportArchiveContract,
  deckExportArchiveBulkContract,
  deckExportPdfContract,
  deckGetByIdContract,
  deckGetSharesContract,
  deckMoveContract,
  deckRealtimeTokenContract,
  deckRefreshLeaseContract,
  deckReleaseLeaseContract,
  deckSetLockContract,
  deckShareContract,
  deckTreeContract,
  deckUnshareContract,
  deckUpdateContract,
  decksContractManifest,
} from "../../contracts/decks/decksContracts";
import { TapizTransferService, collectFileIds } from "../../../Application/services/transfer/TapizTransferService";
import { archiveFileName } from "../../../Application/services/transfer/tapizArchive";

export function createDeckRouter(
  deckService: IDeckService,
  pdfClient: DeckPdfClient,
  imageService: InlineImageService,
  transferService: TapizTransferService,
  realtimeTokenService: RealtimeTokenService,
): Hono {
  const r = new Hono();

  mountContractRouter(r, decksContractManifest, {
    deckTree: async (c, { params }) => {
      const result = await deckService.getTree(params.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckTreeContract, 200, result.value);
    },

    deckCreate: async (c, { body }) => {
      const result = await deckService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckCreateContract, 201, result.value);
    },

    deckGetById: async (c, { params }) => {
      const result = await deckService.getById(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckGetByIdContract, 200, result.value);
    },

    deckUpdate: async (c, { params, body }) => {
      const result = await deckService.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckUpdateContract, 200, result.value);
    },

    deckDelete: async (c, { params }) => {
      const result = await deckService.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckDeleteContract, 200, { ok: true });
    },

    deckDuplicate: async (c, { params, body }) => {
      const result = await deckService.duplicate(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckDuplicateContract, 201, result.value);
    },

    deckMove: async (c, { params, body }) => {
      const result = await deckService.move(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckMoveContract, 200, result.value);
    },

    deckExportPdf: async (c, { params }) => {
      const result = await deckService.getForExport(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      try {
        const pdfBytes = await pdfClient.renderDeck(result.value.content, {
          title: result.value.title,
          defaultBackground: result.value.defaultBackground,
        });
        // Deck titles are free text (often Cyrillic), which `Content-Disposition` cannot carry
        // reliably, so the filename stays id-based like the timetable/billing PDF routes; the
        // client renames the download using the title it already has.
        c.header("Content-Disposition", `attachment; filename="prezentacija-${params.id}.pdf"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, deckExportPdfContract, 200, pdfBytes as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.DECK_PDF_RENDER_FAILED), 500);
      }
    },

    /*
     * `.tapizdeck` download - slides plus every image they reference, including slide backgrounds.
     * Filename stays id-based for the same reason as the PDF route above.
     */
    deckExportArchiveBulk: async (c, { body }) => {
      const assistantId = c.get("user").sub;
      const entries: { fileName: string; archive: Buffer }[] = [];

      /*
       * Sequential for the same reason as the document variant: each deck fetches its own images,
       * and unbounded per-item parallelism is what the serverless connection budget cannot absorb
       * (see apps/api/CLAUDE.md).
       */
      for (const id of body.ids) {
        const loaded = await deckService.loadForArchive(id, assistantId);
        // One inaccessible id fails the whole export: a short ZIP looks like success while
        // silently omitting a deck the caller asked for.
        if (!loaded.ok) return sendError(c, loaded.error, loaded.statusCode);

        try {
          const archive = await transferService.export({
            kind: "deck",
            subjectId: loaded.value.subjectId,
            payload: {
              title: loaded.value.title,
              content: loaded.value.content,
              deckConfig: loaded.value.deckConfig,
            },
            imageFileIds: [
              ...collectFileIds(loaded.value.content),
              ...collectFileIds(loaded.value.deckConfig),
            ],
          });
          entries.push({ fileName: archiveFileName(loaded.value.title, "deck"), archive });
        } catch {
          return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
        }
      }

      try {
        const bundle = transferService.bundle(entries);
        c.header("Content-Disposition", `attachment; filename="prezentacije-${entries.length}.zip"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, deckExportArchiveBulkContract, 200, bundle as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
      }
    },

    deckExportArchive: async (c, { params }) => {
      const loaded = await deckService.loadForArchive(params.id, c.get("user").sub);
      if (!loaded.ok) return sendError(c, loaded.error, loaded.statusCode);

      try {
        const archive = await transferService.export({
          kind: "deck",
          subjectId: loaded.value.subjectId,
          payload: {
            title: loaded.value.title,
            content: loaded.value.content,
            deckConfig: loaded.value.deckConfig,
          },
          // Both the slides and the deck-level config can carry images (a default background).
          imageFileIds: [
            ...collectFileIds(loaded.value.content),
            ...collectFileIds(loaded.value.deckConfig),
          ],
        });
        c.header("Content-Disposition", `attachment; filename="prezentacija-${params.id}.tapizdeck"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, deckExportArchiveContract, 200, archive as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
      }
    },

    deckSetLock: async (c, { params, body }) => {
      const result = await deckService.setLock(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckSetLockContract, 200, result.value);
    },

    /*
     * Presence token. The deck is loaded first so the token is only ever issued for a deck the
     * caller may actually open - the Ably capability is scoped to that one channel, so this check
     * is what keeps an assistant out of other decks' presence.
     */
    deckRealtimeToken: async (c, { params }) => {
      const found = await deckService.getById(params.id, c.get("user").sub);
      if (!found.ok) return sendError(c, found.error, found.statusCode);

      const token = await realtimeTokenService.issueToken(`deck:${params.id}`, c.get("user").sub);
      if (!token.ok) return sendError(c, token.error, token.statusCode);
      return respond(c, deckRealtimeTokenContract, 200, token.value);
    },

    // --- lease ---
    deckAcquireLease: async (c, { params, body }) => {
      const result = await deckService.acquireLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckAcquireLeaseContract, 200, result.value);
    },

    deckRefreshLease: async (c, { params, body }) => {
      const result = await deckService.refreshLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckRefreshLeaseContract, 200, result.value);
    },

    deckReleaseLease: async (c, { params, body }) => {
      const result = await deckService.releaseLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckReleaseLeaseContract, 200, { ok: true });
    },

    // --- shares ---
    deckGetShares: async (c, { params }) => {
      const result = await deckService.getShares(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckGetSharesContract, 200, result.value);
    },

    deckShare: async (c, { params, body }) => {
      const result = await deckService.share(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckShareContract, 201, { ok: true });
    },

    deckUnshare: async (c, { params }) => {
      const result = await deckService.unshare(params.id, c.get("user").sub, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckUnshareContract, 200, { ok: true });
    },
  });

  /*
   * `.tapizdeck` import. Off-contract for the same multipart reason as the image upload below.
   * Always creates a NEW deck; the destination subject comes from the request rather than the
   * archive, since a file from another installation names subjects this instance does not have.
   */
  r.post(
    "/import",
    authenticate,
    authorize("assistant"),
    requireFeature("decks"),
    async (c) => {
      const assistantId = c.get("user").sub;

      let form: FormData;
      try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }

      const fileField = form.get("file");
      if (!fileField || typeof fileField === "string") {
        return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
      }
      const subjectId = Number(form.get("subjectId"));
      if (!Number.isInteger(subjectId) || subjectId <= 0) {
        return sendError(c, structuredError(MessageCode.VALIDATION_ERROR), 400);
      }
      const folderIdRaw = form.get("folderId");
      const folderId = folderIdRaw && typeof folderIdRaw === "string" && folderIdRaw !== ""
        ? Number(folderIdRaw)
        : null;

      // Authorize the destination before unzipping: parsing uploads the archive's images into this
      // subject's storage scope.
      const access = await deckService.authorizeImport(assistantId, subjectId, folderId);
      if (!access.ok) return sendError(c, access.error, access.statusCode);

      const parsed = await transferService.import({
        archive: Buffer.from(await (fileField as File).arrayBuffer()),
        expectedKind: "deck",
        subjectId,
        actorId: assistantId,
        folderPath: "decks/imported",
      });
      if (!parsed.ok) return sendError(c, parsed.error, parsed.statusCode);

      const created = await deckService.createFromImport(assistantId, {
        title: parsed.value.payload.title,
        subjectId,
        folderId,
        content: parsed.value.payload.content,
        deckConfig: parsed.value.payload.deckConfig,
      });
      if (!created.ok) return sendError(c, created.error, created.statusCode);
      return c.json(created.value, 201);
    },
  );

  /*
   * BLOCKED from contract migration, same reason as material attachments: true multipart upload.
   * `checkUploadSize` has to run before `arrayBuffer()` so oversized bodies are never buffered, and
   * the MIME/magic-number check needs the raw `File` — neither is expressible through the contract's
   * Zod `body`. Middleware is applied by hand to match exactly what `mountContractRouter` would add
   * for this manifest (authenticate → assistant → 'decks' feature gate).
   */
  r.post(
    "/:id/images",
    authenticate,
    authorize("assistant"),
    requireFeature("decks"),
    async (c) => {
      const { id: deckId } = parseParams(c, deckIdParamSchema);
      const assistantId = c.get("user").sub;

      // Authorize BEFORE touching the body: an unauthorized caller should never get as far as
      // having their upload buffered.
      const auth = await deckService.authorizeImageUpload(deckId, assistantId);
      if (!auth.ok) return sendError(c, auth.error, auth.statusCode);

      let form: FormData;
      try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
      const fileField = form.get("file");
      if (!fileField || typeof fileField === "string") {
        return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
      }
      const file = fileField as File;
      checkInlineImageSize(c, file);

      const result = await imageService.upload({
        subjectId: auth.value.subjectId,
        actorId: assistantId,
        folderPath: `decks/${deckId}`,
        fileName: file.name || "slika",
        mimeType: file.type || "application/octet-stream",
        buffer: Buffer.from(await file.arrayBuffer()),
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 201);
    },
  );

  /**
   * Signed URLs expire, so the editor resolves them on open instead of persisting a URL next to the
   * `fileId`. GET (not contract-mounted) purely to sit alongside the upload route above.
   */
  r.get(
    "/:id/images/:fileId",
    authenticate,
    authorize("assistant"),
    requireFeature("decks"),
    async (c) => {
      const { id: deckId } = parseParams(c, deckIdParamSchema);
      const fileId = c.req.param("fileId");
      if (!isUuid(fileId)) return sendError(c, structuredError(MessageCode.INVALID_FILE_TYPE), 400);

      const auth = await deckService.authorizeImageRead(deckId, c.get("user").sub);
      if (!auth.ok) return sendError(c, auth.error, auth.statusCode);

      const result = await imageService.resolveUrl(auth.value.subjectId, fileId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 200);
    },
  );

  return r;
}
