import type { TiptapDoc } from "../../dto/documents/TiptapContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../../dto/documents/DocumentConfig";

export class Document {
  id!: number;
  title!: string;
  subject_id!: number;
  folder_id!: number | null;
  owner_assistant_id!: number;
  content!: TiptapDoc;
  header_config!: HeaderConfig;
  footer_config!: FooterConfig;
  page_config!: PageConfig;
  sort_order!: number;
  editing_session_id!: string | null;
  editing_by_assistant_id!: number | null;
  editing_expires_at!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
