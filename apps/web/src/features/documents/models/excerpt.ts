import type { TiptapDoc } from "./DocumentContent";

export interface ExcerptBlock {
  kind: "heading" | "text" | "item" | "row" | "image";
  text: string;
}

interface Node {
  type?: string;
  text?: string;
  content?: Node[];
}

const textOf = (node: Node): string => node.text ?? (node.content ?? []).map(textOf).join("");

/** The first lines of a document, enough to draw a small picture of its first page. */
export function excerptBlocks(doc: TiptapDoc | undefined, max = 16): ExcerptBlock[] {
  const blocks: ExcerptBlock[] = [];
  const add = (kind: ExcerptBlock["kind"], text: string) => {
    if (blocks.length < max && (kind === "image" || text.trim())) blocks.push({ kind, text: text.trim() });
  };
  const visit = (node: Node) => {
    if (blocks.length >= max) return;
    switch (node.type) {
      case "heading": add("heading", textOf(node)); break;
      case "paragraph": add("text", textOf(node)); break;
      case "listItem": add("item", textOf(node)); break;
      case "tableRow": add("row", (node.content ?? []).map(textOf).filter(Boolean).join(" · ")); break;
      case "image": add("image", ""); break;
      default: node.content?.forEach(visit);
    }
  };
  (doc?.content as Node[] | undefined)?.forEach(visit);
  return blocks;
}
