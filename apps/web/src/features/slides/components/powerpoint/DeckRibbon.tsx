import { useTranslation } from "react-i18next";
import { Ribbon } from "../../../../shared/components/ui/ribbon/Ribbon";
import type { useDeckEditorManager } from "../editor/useDeckEditorManager";
import { ClipboardGroup } from "./ClipboardGroup";
import { FontGroup } from "./FontGroup";
import { InsertGroup } from "./InsertGroup";
import { ShowGroup } from "./ShowGroup";
import { SlidesGroup } from "./SlidesGroup";
import { ThemeGroup } from "./ThemeGroup";

interface DeckRibbonProps {
  editor: ReturnType<typeof useDeckEditorManager>;
  deckId: number;
  imageUploading: boolean;
  paneOpen: boolean;
  onAddImage: () => void;
  onDeleteSlide: (index: number) => void;
  onOpenThemes: () => void;
  onPresent: (index: number) => void;
  onTogglePane: () => void;
}

/** One strip of commands in named groups. Someone who may only view gets just the presenting ones. */
export function DeckRibbon({ editor, deckId, imageUploading, paneOpen, onAddImage, onDeleteSlide, onOpenThemes, onPresent, onTogglePane }: DeckRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <Ribbon label={t("ribbon.label")}>
      {editor.canEdit && (
        <>
          <ClipboardGroup editor={editor} deckId={deckId} />
          <SlidesGroup
            canDelete={editor.slides.length > 1}
            onAdd={editor.addSlide}
            onDuplicate={() => editor.duplicateSlide(editor.activeIndex)}
            onDelete={() => onDeleteSlide(editor.activeIndex)}
          />
          <FontGroup editor={editor} />
          <InsertGroup
            imageUploading={imageUploading}
            onAddText={() => editor.addText()}
            onAddImage={onAddImage}
            onAddTable={editor.addTable}
            onAddShape={editor.addShape}
            onAddLine={editor.addLine}
          />
          <ThemeGroup themeId={editor.draft.deckConfig.themeId} onApply={(themeId) => editor.applyTemplate(themeId, false)} onMore={onOpenThemes} />
        </>
      )}
      <ShowGroup paneOpen={paneOpen} onFromStart={() => onPresent(0)} onFromCurrent={() => onPresent(editor.activeIndex)} onTogglePane={onTogglePane} />
    </Ribbon>
  );
}
