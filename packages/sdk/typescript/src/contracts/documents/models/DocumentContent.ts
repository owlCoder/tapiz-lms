/** Tiptap JSON document content (v1 scope). Kept loose; structure is enforced by the editor. */
export interface TiptapDoc {
  type: "doc";
  content: unknown[];
}

export const EMPTY_DOC: TiptapDoc = { type: "doc", content: [] };
