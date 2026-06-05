import type { Editor } from "@tiptap/react";

export type CaseTransform = "upper" | "lower" | "title" | "sentence";

function transform(text: string, mode: CaseTransform): string {
  switch (mode) {
    case "upper":
      return text.toLocaleUpperCase();
    case "lower":
      return text.toLocaleLowerCase();
    case "title":
      // Capitalize the first letter of each word, lowercase the rest.
      return text.toLocaleLowerCase().replace(/(^|\s)(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toLocaleUpperCase());
    case "sentence":
      // Capitalize the first letter of each sentence, lowercase the rest.
      return text.toLocaleLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toLocaleUpperCase());
  }
}

/**
 * Rewrites the currently selected text with the given case transform. This changes the underlying
 * text (not a style), so it survives the server sanitizer and the PDF export without any new mark.
 * No-op when the selection is empty.
 */
export function applyCaseTransform(editor: Editor, mode: CaseTransform): void {
  const { state } = editor;
  const { from, to, empty } = state.selection;
  if (empty) return;
  const selected = state.doc.textBetween(from, to, "\n");
  if (!selected) return;
  const next = transform(selected, mode);
  if (next === selected) return;
  // insertContent over the selection preserves block boundaries reasonably for plain runs.
  editor.chain().focus().insertContentAt({ from, to }, next).run();
}
