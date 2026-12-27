import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { X } from "@tapizlabs/ui";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import type { FooterConfig, HeaderConfig, PageConfig } from "../../models/DocumentConfig";
import { FooterSection } from "./FooterSection";
import { HeaderSection } from "./HeaderSection";
import { PageSection } from "./PageSection";
import { StatsSection } from "./StatsSection";

interface DocumentPanelProps {
  editor: Editor;
  editable: boolean;
  header: HeaderConfig;
  footer: FooterConfig;
  pageConfig: PageConfig;
  onBandsChange: (next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => void;
  onPageChange: (next: PageConfig) => void;
  onClose: () => void;
}

export function DocumentPanel({ editor, editable, header, footer, pageConfig, onBandsChange, onPageChange, onClose }: DocumentPanelProps) {
  const { t } = useTranslation("documents");
  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b border-(--tapiz-card-border) px-4 py-2">
        <h3 className="text-sm font-semibold text-txt-1">{t("word.pageSetup")}</h3>
        <ToolButton title={t("actions.close")} onClick={onClose}><X size={15} /></ToolButton>
      </header>
      <PageSection pageConfig={pageConfig} editable={editable} onChange={onPageChange} />
      <HeaderSection header={header} editable={editable} onChange={(headerConfig) => onBandsChange({ headerConfig, footerConfig: footer })} />
      <FooterSection footer={footer} editable={editable} onChange={(footerConfig) => onBandsChange({ headerConfig: header, footerConfig })} />
      <StatsSection editor={editor} />
    </>
  );
}
