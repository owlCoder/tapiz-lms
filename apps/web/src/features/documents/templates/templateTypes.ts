import type { TiptapDoc } from "../models/DocumentContent";

export type DocumentTemplateCategory =
  | "featured"
  | "teaching"
  | "assessment"
  | "administration"
  | "research"
  | "student";

/**
 * A starter document: a content skeleton, not a visual theme.
 * Page setup and header/footer stay on their existing defaults.
 */
export interface DocumentTemplate {
  id: string;
  /** Inline copy for catalogues added after the original localized set. */
  name?: string;
  description?: string;
  /** i18n key suffix, resolved as `templates.<id>.name` / `.description`. */
  category: DocumentTemplateCategory;
  /** Glyph name from the curated icon set, chosen per template in the gallery. */
  icon: DocumentTemplateIcon;
  featured?: boolean;
  /** Builds the starter body. Called once on create; the result is saved as document content. */
  build: () => TiptapDoc;
}

/** Names must exist in the `@tapizlabs/ui` icon barrel. */
export type DocumentTemplateIcon =
  | "FileText"
  | "BookOpen"
  | "ClipboardCheck"
  | "Calendar"
  | "Users"
  | "Trophy"
  | "FlaskConical"
  | "BarChart"
  | "CheckSquare"
  | "Mail"
  | "Presentation"
  | "Search";
