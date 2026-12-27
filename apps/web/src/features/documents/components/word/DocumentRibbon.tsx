import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { Gear } from "@tapizlabs/ui";
import { Ribbon } from "../../../../shared/components/ui/ribbon/Ribbon";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { ClipboardGroup } from "./ClipboardGroup";
import { FontGroup } from "./FontGroup";
import { InsertGroup } from "./InsertGroup";
import { ParagraphGroup } from "./ParagraphGroup";
import { StyleGroup } from "./StyleGroup";

interface DocumentRibbonProps {
  editor: Editor;
  imageUploading: boolean;
  pageSetupOpen: boolean;
  onImage: () => void;
  onLink: () => void;
  onPageSetup: () => void;
}

/** The commands of the editor, grouped and ordered the way a word processor has them. */
export function DocumentRibbon({ editor, imageUploading, pageSetupOpen, onImage, onLink, onPageSetup }: DocumentRibbonProps) {
  const { t } = useTranslation("documents");
  return (
    <Ribbon label={t("editor.moreFormatting")}>
      <ClipboardGroup editor={editor} />
      <FontGroup editor={editor} />
      <ParagraphGroup editor={editor} />
      <StyleGroup editor={editor} />
      <InsertGroup editor={editor} imageUploading={imageUploading} onImage={onImage} onLink={onLink} />
      <RibbonGroup label={t("layout.groupPage")}>
        <div data-help="properties">
          <RibbonButton icon={<Gear size={20} />} label={t("word.pageShort")} title={t("word.pageSetup")} active={pageSetupOpen} onClick={onPageSetup} />
        </div>
      </RibbonGroup>
    </Ribbon>
  );
}
