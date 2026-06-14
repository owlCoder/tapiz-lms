import type { jsPDF } from "jspdf";
import { renderBlock } from "./tiptapToPdf/blockRenderers";
import { type TiptapNode, type Cursor } from "./tiptapToPdf/types";

export function renderTiptapDoc(doc: jsPDF, content: unknown, startY: number): void {
  const root = content as TiptapNode | undefined;
  const cur: Cursor = {
    doc,
    y: startY,
    pageW: doc.internal.pageSize.getWidth(),
    pageH: doc.internal.pageSize.getHeight(),
  };
  const blocks = root?.type === "doc" && Array.isArray(root.content) ? root.content : [];
  for (const block of blocks) renderBlock(cur, block);
}
