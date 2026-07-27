/** Tiptap JSON document content (v1 scope). Kept loose; structure is enforced by the editor. */
export interface TiptapDoc {
  type: "doc";
  content: unknown[];
}

export const EMPTY_DOC: TiptapDoc = { type: "doc", content: [] };

/**
 * Collects every inline image's storage file id, at any nesting depth (images can sit inside table
 * cells or blockquotes). Used on open to resolve all ids to signed URLs in one pass, rather than
 * discovering them one render at a time.
 */
export function collectImageFileIds(doc: TiptapDoc | undefined): string[] {
  const ids: string[] = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; attrs?: { fileId?: unknown }; content?: unknown[] };
    if (n.type === "image" && typeof n.attrs?.fileId === "string") ids.push(n.attrs.fileId);
    if (Array.isArray(n.content)) n.content.forEach(visit);
  };
  doc?.content?.forEach(visit);
  return ids;
}
