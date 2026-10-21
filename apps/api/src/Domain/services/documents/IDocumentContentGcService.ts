export interface DocumentContentGcReport {
  dryRun: boolean;
  objectsScanned: number;
  /** Body objects older than the grace period that no document points at. */
  orphansFound: number;
  orphansDeleted: number;
  /** Storage list/delete calls that failed this pass. Non-zero means the sweep is not clean. */
  failures: number;
  /** Pass back as `cursor` to continue; null once the whole listing was scanned. */
  nextCursor: string | null;
  done: boolean;
}

export interface IDocumentContentGcService {
  run(opts: { dryRun: boolean; cursor?: string }): Promise<DocumentContentGcReport>;
}
