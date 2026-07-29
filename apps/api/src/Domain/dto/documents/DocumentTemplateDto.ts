import type { TiptapDoc } from "./TiptapContent";
import type { FooterConfig, HeaderConfig, PageConfig } from "./DocumentConfig";

/** A faculty-authored template as listed in the gallery. Content is omitted: the list view only
 * needs labels, and template bodies are large jsonb blobs. */
export interface DocumentTemplateListItem {
  id: number;
  name: string;
  description: string | null;
  /** Null when the author's account has since been removed (`created_by` is ON DELETE SET NULL). */
  createdByName: string | null;
  createdAt: string;
}

/** A template with its body, returned when one is actually applied to a new document. */
export interface DocumentTemplateDetail extends DocumentTemplateListItem {
  content: TiptapDoc;
  headerConfig: HeaderConfig;
  footerConfig: FooterConfig;
  pageConfig: PageConfig;
}

/** Saves an existing document as a reusable template for the author's faculty. */
export interface CreateDocumentTemplateDto {
  /** Source document; its content and page setup are copied at save time. */
  documentId: number;
  name: string;
  description?: string;
}

export interface UpdateDocumentTemplateDto {
  name?: string;
  description?: string | null;
}
