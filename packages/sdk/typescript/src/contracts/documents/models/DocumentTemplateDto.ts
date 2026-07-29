import type { TiptapDoc } from "./DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "./DocumentConfig";

/**
 * A faculty-authored document template.
 *
 * Distinct from the built-in starter templates in the web app, which are hardcoded and ship with
 * the product. These are saved from a real document by an assistant and shared with their faculty.
 */
export interface DocumentTemplateListItem {
  id: number;
  name: string;
  description: string | null;
  /** Null when the author's account has since been removed. */
  createdByName: string | null;
  createdAt: string;
}

/** A template with its body, returned when one is applied to a new document. */
export interface DocumentTemplateDetail extends DocumentTemplateListItem {
  content: TiptapDoc;
  headerConfig: HeaderConfig;
  footerConfig: FooterConfig;
  pageConfig: PageConfig;
}

export interface CreateDocumentTemplateDto {
  /** Source document; its content and page setup are copied at save time. */
  documentId: number;
  name: string;
  description?: string;
}

export interface UpdateDocumentTemplateDto {
  name?: string;
  /** Null clears the description. */
  description?: string | null;
}
