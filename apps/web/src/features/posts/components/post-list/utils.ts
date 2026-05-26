export function extractPlainText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!content || typeof content !== "object") return "";

  const node = content as { text?: string; content?: unknown[] };
  if (node.text) return node.text;
  if (Array.isArray(node.content)) return node.content.map(extractPlainText).join("");
  return "";
}

export function parsePostContent(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    return content;
  }
}

