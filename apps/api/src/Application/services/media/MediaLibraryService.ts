import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import { Err, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { InlineImageLibraryItem, InlineImageService } from "./InlineImageService";

/**
 * Subject-level reusable media facade for Docs and Decks.
 *
 * Authorization lives here rather than in the route: a caller must be assigned to the subject
 * before any storage-backed library metadata or delete operation is exposed. The library itself is
 * uploader-owned inside that subject, so one assistant cannot remove another assistant's assets.
 */
export class MediaLibraryService {
  constructor(
    private readonly subjectService: ISubjectService,
    private readonly inlineImages: InlineImageService,
  ) {}

  async listImages(assistantId: number, subjectId: number): Promise<Result<InlineImageLibraryItem[]>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return Err(access.error, access.statusCode);
    return this.inlineImages.listLibrary(subjectId, assistantId);
  }

  async deleteImage(assistantId: number, subjectId: number, fileId: string): Promise<Result<void>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return Err(access.error, access.statusCode);
    return this.inlineImages.deleteLibraryImage(subjectId, assistantId, fileId);
  }

  private async authorize(assistantId: number, subjectId: number): Promise<Result<void>> {
    const subjects = await this.subjectService.getMySubjects(assistantId);
    if (!subjects.ok) return Err(subjects.error, subjects.statusCode);
    return subjects.value.some((subject) => subject.id === subjectId)
      ? { ok: true, value: undefined }
      : ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
  }
}
