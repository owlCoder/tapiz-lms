import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentContentStore } from "../../../Domain/ports/IDocumentContentStore";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { DocumentContentGcReport, IDocumentContentGcService } from "../../../Domain/services/documents/IDocumentContentGcService";
import { isErr } from "../../../shared/result";

/** Younger objects may belong to a save whose pointer swap has not committed yet. */
const GRACE_MS = 24 * 60 * 60 * 1000;
// Same budget as the retention run: an unfinished pass reports where to continue.
const TIME_BUDGET_MS = 40_000;

/**
 * Removes document body objects nothing points at. Saves delete the replaced object right away;
 * this only catches what that missed (a failed delete, an instance frozen mid-save, documents
 * removed by a subject/faculty cascade). It lists every body object under the LMS storage root, so
 * objects of deleted subjects are found too. Embedded images are out of scope: other documents,
 * templates and decks can share them, so they are never hard-deleted here.
 */
export class DocumentContentGcService implements IDocumentContentGcService {
  constructor(
    private readonly repo: IDocumentRepository,
    private readonly store: IDocumentContentStore,
    private readonly logger: ILogger,
  ) {}

  async run(opts: { dryRun: boolean; cursor?: string }): Promise<DocumentContentGcReport> {
    const report: DocumentContentGcReport = {
      dryRun: opts.dryRun,
      objectsScanned: 0,
      orphansFound: 0,
      orphansDeleted: 0,
      failures: 0,
      nextCursor: null,
      done: true,
    };
    if (!this.store.enabled) return report;

    const deadline = Date.now() + TIME_BUDGET_MS;
    const cutoff = Date.now() - GRACE_MS;
    let cursor = opts.cursor;
    const stopAt = (resumeFrom: string | undefined): DocumentContentGcReport => {
      report.nextCursor = resumeFrom ?? null;
      report.done = false;
      return report;
    };

    for (;;) {
      if (Date.now() >= deadline) return stopAt(cursor);
      let page;
      try {
        page = await this.store.listAll(cursor);
      } catch (e) {
        // Not a clean sweep: report it and hand back the same cursor so the caller retries this page.
        this.logger.error("[DocumentContentGc] list failed", { error: e });
        report.failures++;
        return stopAt(cursor);
      }
      report.objectsScanned += page.items.length;

      const candidates = page.items.filter((item) => item.createdAt.getTime() < cutoff).map((item) => item.fileId);
      if (candidates.length > 0) {
        const referenced = await this.repo.findReferencedContentFileIds(candidates);
        if (isErr(referenced)) throw new Error("Document content GC could not check references");
        const keep = new Set(referenced.value);
        for (const fileId of candidates) {
          // Stopping mid-page resumes from this page's cursor; deleted objects simply drop out of it.
          if (Date.now() >= deadline) return stopAt(cursor);
          if (keep.has(fileId)) continue;
          report.orphansFound++;
          if (report.dryRun) continue;
          try {
            await this.store.deleteAnywhere(fileId);
            report.orphansDeleted++;
          } catch (e) {
            this.logger.warn("[DocumentContentGc] delete failed", { fileId, error: e });
            report.failures++;
          }
        }
      }

      if (!page.nextCursor) return report;
      cursor = page.nextCursor;
    }
  }
}
