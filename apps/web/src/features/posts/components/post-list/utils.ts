import { z } from "zod";

const tiptapNodeSchema: z.ZodType<unknown> = z.lazy(() => z.object({
  type: z.string().optional(),
  text: z.string().optional(),
  attrs: z.record(z.string(), z.unknown()).optional(),
  content: z.array(tiptapNodeSchema).optional(),
  marks: z.array(z.unknown()).optional(),
}).passthrough());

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
    const parsed = JSON.parse(content) as unknown;
    return tiptapNodeSchema.catch(content).parse(parsed);
  } catch {
    return content;
  }
}

export function parsePostEditorContent(content: string): unknown {
  if (!content) return "";
  return parsePostContent(content);
}

export function normalizePostEditorContent(content: string): string {
  const parsed = parsePostEditorContent(content);
  return parsed ? JSON.stringify(parsed) : "";
}
