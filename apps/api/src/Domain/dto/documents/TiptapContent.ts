/** Tiptap mark types allowed in document content. */
export type AllowedMarkType =
  | "bold"
  | "italic"
  | "underline"
  | "textStyle"
  | "highlight"
  | "subscript"
  | "superscript";

/** Tiptap node types allowed in document content (v1). */
export type AllowedNodeType =
  | "doc"
  | "heading"
  | "paragraph"
  | "bulletList"
  | "orderedList"
  | "listItem"
  | "blockquote"
  | "horizontalRule"
  | "table"
  | "tableRow"
  | "tableHeader"
  | "tableCell"
  | "text"
  | "hardBreak"
  /** Inline image; carries a storage `fileId` attr, never a `src`. See `tiptapSanitizer`. */
  | "image";

export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

export interface TiptapDoc {
  type: "doc";
  content: TiptapNode[];
}
