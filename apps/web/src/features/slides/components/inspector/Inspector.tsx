import { textFormattingOf } from "../editor/textElementFormat";
import type { useDeckEditorManager } from "../editor/useDeckEditorManager";
import { useSelectionFormatting } from "../editor/useSelectionFormatting";
import { ArrangeSection } from "./ArrangeSection";
import { ShapeSection } from "./ShapeSection";
import { SlideSection } from "./SlideSection";
import { TextSection } from "./TextSection";

interface InspectorProps {
  editor: ReturnType<typeof useDeckEditorManager>;
  onOpenThemes: () => void;
}

/** The properties of whatever is selected; of the slide when nothing is. */
export function Inspector({ editor, onOpenThemes }: InspectorProps) {
  const selected = editor.selectedElement;
  const background = editor.activeSlide?.background?.type === "color" ? editor.activeSlide.background.color : "#ffffff";
  const { selection, texts, update, format, color } = useSelectionFormatting(editor);

  return (
    <div inert={!editor.canEdit} className={editor.canEdit ? undefined : "opacity-50"}>
      {!selected ? (
        <SlideSection
          background={background}
          themeId={editor.draft.deckConfig.themeId}
          onBackground={editor.setSlideBackground}
          onAllBackgrounds={editor.setAllSlideBackgrounds}
          onApplyTheme={(themeId) => editor.applyTemplate(themeId, false)}
          onOpenThemes={onOpenThemes}
        />
      ) : (
        <>
          {selected.type === "text" && (
            <TextSection
              element={selected}
              formatting={textFormattingOf(selected)}
              onColor={color}
              onFormat={format}
              onSpacing={(patch) => { for (const element of texts) update(element.id, patch); }}
            />
          )}
          {(selected.type === "shape" || selected.type === "line" || selected.type === "image") && (
            <ShapeSection element={selected} onColor={color} onUpdate={(patch) => update(selected.id, patch)} />
          )}
          <ArrangeSection
            element={selected}
            canDistribute={selection.length >= 3}
            onDuplicate={() => editor.duplicateElement(selected.id)}
            onReorder={(direction) => editor.reorderElement(selected.id, direction)}
            onDelete={() => editor.deleteElement(selected.id)}
            onAlign={editor.alignSelectedElements}
            onDistribute={editor.distributeSelectedElements}
            onUpdate={(patch) => update(selected.id, patch)}
          />
        </>
      )}
    </div>
  );
}
