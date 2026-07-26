import type { TextElement } from "../models";

export interface TextFormatting {
  color: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  align: "left" | "center" | "right";
}

export const DEFAULT_TEXT_FORMATTING: TextFormatting = {
  color: "#171321",
  fontSize: 24,
  fontFamily: "Arial",
  bold: false,
  align: "left",
};

export function textOf(element: TextElement): string {
  const paragraphs = Array.isArray(element.content?.content) ? element.content.content : [];
  return paragraphs
    .map((paragraph) => {
      const node = paragraph as { content?: { text?: string }[] };
      return (node.content ?? []).map((child) => child.text ?? "").join("");
    })
    .join("\n");
}

export function textFormattingOf(element: TextElement): TextFormatting {
  const paragraphs = Array.isArray(element.content?.content) ? element.content.content : [];
  const paragraph = paragraphs[0] as {
    attrs?: { textAlign?: TextFormatting["align"] };
    content?: Array<{ marks?: Array<{ type?: string; attrs?: Record<string, unknown> }> }>;
  } | undefined;
  const marks = paragraph?.content?.[0]?.marks ?? [];
  const style = marks.find((mark) => mark.type === "textStyle")?.attrs;
  return {
    color: typeof style?.color === "string" ? style.color : DEFAULT_TEXT_FORMATTING.color,
    fontSize: typeof style?.fontSize === "string"
      ? Number.parseInt(style.fontSize, 10) || DEFAULT_TEXT_FORMATTING.fontSize
      : DEFAULT_TEXT_FORMATTING.fontSize,
    fontFamily: typeof style?.fontFamily === "string"
      ? style.fontFamily
      : DEFAULT_TEXT_FORMATTING.fontFamily,
    bold: marks.some((mark) => mark.type === "bold"),
    align: paragraph?.attrs?.textAlign ?? "left",
  };
}

export function docFromText(
  text: string,
  formatting: TextFormatting,
): TextElement["content"] {
  const marks = [
    ...(formatting.bold ? [{ type: "bold" }] : []),
    {
      type: "textStyle",
      attrs: {
        color: formatting.color,
        fontSize: `${formatting.fontSize}px`,
        fontFamily: formatting.fontFamily,
      },
    },
  ];
  return {
    type: "doc",
    content: text.split("\n").map((line) => ({
      type: "paragraph",
      attrs: { textAlign: formatting.align },
      content: line ? [{ type: "text", text: line, marks }] : [],
    })),
  };
}
