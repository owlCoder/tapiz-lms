import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { ClipboardPaste, Copy, Scissors } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { RibbonStack } from "../../../../shared/components/ui/ribbon/RibbonStack";
import { useClipboardActions } from "../editor/useClipboardActions";

export function ClipboardGroup({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const { copySelection, cutSelection, pasteSelection } = useClipboardActions(editor);
  return (
    <RibbonGroup label={t("word.group.clipboard")}>
      <RibbonButton icon={<ClipboardPaste size={20} />} label={t("editor.paste")} onClick={() => { void pasteSelection(); }} />
      <RibbonStack>
        <RibbonButton size="icon" icon={<Scissors size={15} />} label={t("editor.cut")} onClick={() => { void cutSelection(); }} />
        <RibbonButton size="icon" icon={<Copy size={15} />} label={t("editor.copy")} onClick={() => { void copySelection(); }} />
      </RibbonStack>
    </RibbonGroup>
  );
}
