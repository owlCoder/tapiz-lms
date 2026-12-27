import { useTranslation } from "react-i18next";
import { ClipboardPaste, Copy, Scissors } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { RibbonStack } from "../../../../shared/components/ui/ribbon/RibbonStack";
import type { useDeckEditorManager } from "../editor/useDeckEditorManager";

/** Cut, copy and paste act on the selected elements, or on the whole slide when nothing is selected. */
export function ClipboardGroup({ editor, deckId }: { editor: ReturnType<typeof useDeckEditorManager>; deckId: number }) {
  const { t } = useTranslation("slides");
  const elements = editor.selectedIds.length > 0;
  const slideCopy = editor.slideClipboard;
  const canPaste = editor.hasElementClipboard
    || Boolean(slideCopy && (slideCopy.mode === "copy" || slideCopy.sourceDeckId === deckId));

  return (
    <RibbonGroup label={t("ribbon.clipboard")}>
      <RibbonButton
        icon={<ClipboardPaste size={20} />}
        label={t("ribbon.paste")}
        disabled={!canPaste}
        onClick={() => { if (editor.hasElementClipboard) editor.pasteElements(); else editor.pasteSlide(editor.activeIndex); }}
      />
      <RibbonStack>
        <RibbonButton size="icon" icon={<Scissors size={15} />} label={t("ribbon.cut")} onClick={() => { if (elements) editor.cutSelectedElements(); else editor.cutSlide(editor.activeIndex); }} />
        <RibbonButton size="icon" icon={<Copy size={15} />} label={t("ribbon.copy")} onClick={() => { if (elements) editor.copySelectedElements(); else editor.copySlide(editor.activeIndex); }} />
      </RibbonStack>
    </RibbonGroup>
  );
}
