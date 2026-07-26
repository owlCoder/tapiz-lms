import { Hono } from "hono";
import type { IDeckService } from "../../../Domain/services/decks/IDeckService";
import type { DeckPdfClient } from "../../../Application/services/decks/DeckPdfClient";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  deckAcquireLeaseContract,
  deckCreateContract,
  deckDeleteContract,
  deckDuplicateContract,
  deckExportPdfContract,
  deckGetByIdContract,
  deckGetSharesContract,
  deckMarkSharesSeenContract,
  deckMoveContract,
  deckRefreshLeaseContract,
  deckReleaseLeaseContract,
  deckSetLockContract,
  deckShareContract,
  deckTreeContract,
  deckUnseenCountContract,
  deckUnshareContract,
  deckUpdateContract,
  decksContractManifest,
} from "../../contracts/decks/decksContracts";

export function createDeckRouter(deckService: IDeckService, pdfClient: DeckPdfClient): Hono {
  const r = new Hono();

  mountContractRouter(r, decksContractManifest, {
    // --- shared badge (static paths before :id) ---
    deckUnseenCount: async (c) => {
      const result = await deckService.countUnseenShares(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckUnseenCountContract, 200, result.value);
    },

    deckMarkSharesSeen: async (c) => {
      const result = await deckService.markSharesSeen(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckMarkSharesSeenContract, 200, { ok: true });
    },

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

    deckSetLock: async (c, { params, body }) => {
      const result = await deckService.setLock(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckSetLockContract, 200, result.value);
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

  return r;
}
