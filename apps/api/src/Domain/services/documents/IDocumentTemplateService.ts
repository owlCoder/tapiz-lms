import type { Result } from "../../../shared/result";
import type {
  CreateDocumentTemplateDto,
  DocumentTemplateDetail,
  DocumentTemplateListItem,
  UpdateDocumentTemplateDto,
} from "../../dto/documents/DocumentTemplateDto";

/**
 * Faculty-scoped document templates.
 *
 * Every method takes the caller's `facultyId` explicitly rather than deriving it internally: it
 * comes from the authenticated token at the route boundary, so it can never be supplied by the
 * request body.
 */
export interface IDocumentTemplateService {
  list(facultyId: number): Promise<Result<DocumentTemplateListItem[]>>;

  getById(id: number, facultyId: number): Promise<Result<DocumentTemplateDetail>>;

  /** Copies an existing document's body and page setup into a reusable template. */
  createFromDocument(
    dto: CreateDocumentTemplateDto,
    assistantId: number,
    facultyId: number,
  ): Promise<Result<DocumentTemplateListItem>>;

  update(
    id: number,
    dto: UpdateDocumentTemplateDto,
    facultyId: number,
  ): Promise<Result<DocumentTemplateListItem>>;

  remove(id: number, facultyId: number): Promise<Result<void>>;
}
