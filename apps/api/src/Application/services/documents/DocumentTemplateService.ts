import type { IDocumentTemplateService } from "../../../Domain/services/documents/IDocumentTemplateService";
import type { IDocumentTemplateRepository } from "../../../Domain/repositories/document/IDocumentTemplateRepository";
import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type {
  CreateDocumentTemplateDto,
  DocumentTemplateDetail,
  DocumentTemplateListItem,
  UpdateDocumentTemplateDto,
} from "../../../Domain/dto/documents/DocumentTemplateDto";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { sanitizeTiptapDoc } from "./tiptapSanitizer";
import { DocumentAccessPolicy } from "./documentAccessPolicy";
import type { DocumentContentGateway } from "./DocumentContentGateway";

export class DocumentTemplateService implements IDocumentTemplateService {
  private readonly accessPolicy: DocumentAccessPolicy;

  constructor(
    private readonly repo: IDocumentTemplateRepository,
    documentRepo: IDocumentRepository,
    folderRepo: IDocumentFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly documentContent: DocumentContentGateway,
  ) {
    this.accessPolicy = new DocumentAccessPolicy(documentRepo, folderRepo, subjectAssistantRepo);
  }

  async list(facultyId: number): Promise<Result<DocumentTemplateListItem[]>> {
    return this.repo.listByFaculty(facultyId);
  }

  async getById(id: number, facultyId: number): Promise<Result<DocumentTemplateDetail>> {
    const found = await this.repo.findById(id, facultyId);
    if (isErr(found)) return found as Result<DocumentTemplateDetail>;
    if (!found.value) return ErrCode(MessageCode.TEMPLATE_NOT_FOUND);
    return Ok(found.value);
  }

  async createFromDocument(
    dto: CreateDocumentTemplateDto,
    assistantId: number,
    facultyId: number,
  ): Promise<Result<DocumentTemplateListItem>> {
    /*
     * The caller must be able to read the source document. Without this, anyone could turn a
     * colleague's private document into a faculty-wide template just by guessing its id — the
     * template body is a verbatim copy, so this check is what stops it leaking.
     */
    const source = await this.accessPolicy.loadDocumentWithPermission(dto.documentId, assistantId);
    if (isErr(source)) return source as Result<DocumentTemplateListItem>;

    const { document } = source.value;

    /*
     * Re-sanitized on save rather than trusted as already-clean. The stored document was
     * sanitized when it was written, but the allowlist changes over time (links and page breaks
     * were added recently), so a template saved from an old document is normalised to today's
     * rules instead of carrying forward whatever passed back then.
     */
    const body = await this.documentContent.read(document);
    if (isErr(body)) return body as Result<DocumentTemplateListItem>;
    const content = sanitizeTiptapDoc(body.value);

    const name = dto.name.trim();
    const description = dto.description?.trim();

    return this.repo.create({
      facultyId,
      name,
      description: description ? description : null,
      content,
      headerConfig: document.header_config ?? {},
      footerConfig: document.footer_config ?? {},
      pageConfig: document.page_config ?? {},
      createdBy: assistantId,
    });
  }

  async update(
    id: number,
    dto: UpdateDocumentTemplateDto,
    facultyId: number,
  ): Promise<Result<DocumentTemplateListItem>> {
    const name = dto.name?.trim();
    const description = dto.description === null ? null : dto.description?.trim();

    const updated = await this.repo.rename(id, facultyId, {
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description: description ? description : null } : {}),
    });
    if (isErr(updated)) return updated as Result<DocumentTemplateListItem>;
    if (!updated.value) return ErrCode(MessageCode.TEMPLATE_NOT_FOUND);
    return Ok(updated.value);
  }

  async remove(id: number, facultyId: number): Promise<Result<void>> {
    const removed = await this.repo.remove(id, facultyId);
    if (isErr(removed)) return removed as Result<void>;
    if (!removed.value) return ErrCode(MessageCode.TEMPLATE_NOT_FOUND);
    return Ok(undefined);
  }
}
