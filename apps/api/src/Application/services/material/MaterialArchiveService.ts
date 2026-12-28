import { zipSync } from "fflate";
import type { ArchiveRequester, IMaterialArchiveService, SubjectArchive } from "../../../Domain/services/material/IMaterialArchiveService";
import type { IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../../Infrastructure/storage/SubjectScopeResolver";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { refusalCode } from "../storage/storageRefusal";

/** Hard cap for the summed attachment bytes — the whole archive is built in memory. */
const MAX_ARCHIVE_BYTES = 200 * 1024 * 1024;
const DOWNLOAD_CONCURRENCY = 5;

/** Windows/zip-hostile characters out; keeps diacritics so titles stay readable. */
function sanitizeEntryName(name: string): string {
  // Control chars via escapes (not literals) so the source file stays plain text.
  const hostile = new RegExp('[<>:"/\\|?*\x00-\x1f]', "g");
  return name.replace(hostile, "_").trim() || "_";
}

export class MaterialArchiveService implements IMaterialArchiveService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly storage: IFileStorageProvider,
    private readonly scopeResolver: SubjectScopeResolver,
    private readonly logger: ILogger,
  ) {}

  /**
   * The archive both exposes every attachment of a subject at once and builds up to
   * 200 MB in memory per call, so it must never run for a subject the requester
   * doesn't belong to (IDOR + cost amplification). faculty_manager/super_admin are
   * staff roles with institution-wide visibility and pass without a subject check.
   */
  private async assertSubjectAccess(subjectId: number, requester: ArchiveRequester): Promise<Result<void>> {
    if (requester.role === "student") {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(requester.id, subjectId);
      if (!enrolled.ok) return enrolled;
      if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
      return Ok(undefined);
    }
    if (requester.role === "assistant") {
      const access = await this.subjectAssistantRepo.hasAccess(requester.id, subjectId);
      if (!access.ok) return access;
      if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
      return Ok(undefined);
    }
    return Ok(undefined);
  }

  async buildSubjectArchive(subjectId: number, requester: ArchiveRequester): Promise<Result<SubjectArchive>> {
    if (this.storage.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const accessResult = await this.assertSubjectAccess(subjectId, requester);
    if (!accessResult.ok) return accessResult;

    const visibleOnly = requester.role === "student";
    const materialsResult = await this.materialRepo.findBySubjectGrouped(subjectId, visibleOnly);
    if (!materialsResult.ok) return materialsResult;

    const entries = materialsResult.value.flatMap((material) =>
      material.attachments.map((attachment) => ({ material, attachment })),
    );
    if (entries.length === 0) return ErrCode(MessageCode.ARCHIVE_EMPTY);

    const totalBytes = entries.reduce((sum, e) => sum + e.attachment.size, 0);
    if (totalBytes > MAX_ARCHIVE_BYTES) return ErrCode(MessageCode.ARCHIVE_TOO_LARGE);

    const scope = await this.scopeResolver.resolveSubjectScope(subjectId);

    const files: Record<string, Uint8Array> = {};
    try {
      const downloaded = await mapWithConcurrency(entries, DOWNLOAD_CONCURRENCY, async ({ attachment }) => {
        const result = await this.storage.download(attachment.fileId, scope);
        return "body" in result && result.body ? result.body : null;
      });

      downloaded.forEach((body, i) => {
        if (!body) return; // orphaned storage row — skip instead of failing the whole archive
        const { material, attachment } = entries[i];
        const dir = material.folder ? `${sanitizeEntryName(material.folder)}/` : "";
        let entryName = `${dir}${sanitizeEntryName(material.title)}/${sanitizeEntryName(attachment.fileName)}`;
        while (files[entryName]) entryName = `${attachment.id}-${entryName}`;
        files[entryName] = body;
      });
    } catch (e) {
      const refused = refusalCode(e);
      if (refused) return ErrCode(refused);
      this.logger.error("[MaterialArchiveService] storage download failed", { subjectId, error: e });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    if (Object.keys(files).length === 0) return ErrCode(MessageCode.ARCHIVE_EMPTY);

    // level 0 (store): attachments are mostly already-compressed formats (pdf/zip/pptx),
    // so recompressing burns serverless CPU for ~no size win.
    const zip = zipSync(files, { level: 0 });
    return Ok({ zip, fileName: `materijali-predmet-${subjectId}.zip` });
  }
}
