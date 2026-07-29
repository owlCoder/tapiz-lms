import type { Result } from "../../../shared/result";
import type {
  DocumentTemplateDetail,
  DocumentTemplateListItem,
} from "../../dto/documents/DocumentTemplateDto";
import type { TiptapDoc } from "../../dto/documents/TiptapContent";

export interface CreateTemplateRow {
  facultyId: number;
  name: string;
  description: string | null;
  content: TiptapDoc;
  headerConfig: unknown;
  footerConfig: unknown;
  pageConfig: unknown;
  createdBy: number;
}

export interface IDocumentTemplateRepository {
  /** Gallery listing for one faculty. Excludes content; see `findById` for the body. */
  listByFaculty(facultyId: number): Promise<Result<DocumentTemplateListItem[]>>;

  /**
   * One template with its body. Takes `facultyId` so the scope check is part of the query rather
   * than a separate read the caller could forget.
   */
  findById(id: number, facultyId: number): Promise<Result<DocumentTemplateDetail | null>>;

  create(row: CreateTemplateRow): Promise<Result<DocumentTemplateListItem>>;

  rename(
    id: number,
    facultyId: number,
    fields: { name?: string; description?: string | null },
  ): Promise<Result<DocumentTemplateListItem | null>>;

  /** Returns false when no row matched, so the service can distinguish 404 from success. */
  remove(id: number, facultyId: number): Promise<Result<boolean>>;
}
