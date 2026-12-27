import type { SlideElement, TextElement } from "../../models";
import { docFromText, textFormattingOf, textOf, type TextFormatting } from "./textElementFormat";
import type { useDeckEditorManager } from "./useDeckEditorManager";

/** Restyles everything selected, so the format pane and the ribbon act the same way. */
export function useSelectionFormatting(editor: ReturnType<typeof useDeckEditorManager>) {
  const selected = editor.selectedElement;
  const selection = editor.selectedElements?.length ? editor.selectedElements : selected ? [selected] : [];
  const update = (id: string, patch: object) => editor.updateElement(id, patch as Partial<SlideElement>);
  const texts = selection.filter((element): element is TextElement => element.type === "text" && !element.locked);

  // Every selected text takes the change, each on top of its own formatting.
  const format = (patch: Partial<TextFormatting>) => {
    for (const element of texts) update(element.id, { content: docFromText(textOf(element), { ...textFormattingOf(element), ...patch }) });
  };
  // One colour control restyles a mixed selection on the property each kind uses.
  const color = (value: string) => {
    format({ color: value });
    for (const element of selection) {
      if (element.locked) continue;
      if (element.type === "shape") update(element.id, { fill: value });
      else if (element.type === "line") update(element.id, { stroke: value });
    }
  };

  return { selection, texts, update, format, color };
}
