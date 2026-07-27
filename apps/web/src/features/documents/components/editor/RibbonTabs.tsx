import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { RIBBON_TABS, type RibbonTab } from "./ribbonTabTypes";

export type { RibbonTab } from "./ribbonTabTypes";
export { RIBBON_TABS } from "./ribbonTabTypes";

interface Props {
  activeTab: RibbonTab;
  onTabChange: (tab: RibbonTab) => void;
  onHelpClick: () => void;
  /** Reflects the browser's real fullscreen state, not the last button press. */
  editorFullscreen: boolean;
  onToggleEditorFullscreen: () => void;
}

export function RibbonTabs({
  activeTab, onTabChange, onHelpClick, editorFullscreen, onToggleEditorFullscreen,
}: Props) {
  const { t } = useTranslation("documents");
  return (
    <div className="flex items-end gap-1 overflow-x-auto px-3 pb-1 text-txt-2">
      {RIBBON_TABS.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            className={`rounded-lg border px-3 py-1.5 text-xs-plus font-medium capitalize transition-colors ${
              isActive ? "border-primary-300/25 bg-primary-300/10 text-primary-300" : "border-transparent text-txt-3 hover:bg-ink-200 hover:text-txt-1"
            }`}
          >
            {tab === "header" ? t("pdf.header") : tab === "footer" ? t("pdf.footer") : t(`ribbon.${tab}`)}
          </button>
        );
      })}
      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          onClick={onHelpClick}
          className="flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-xs-plus font-medium text-txt-3 transition-colors hover:bg-ink-200 hover:text-txt-1"
        >
          <Icon.Info size={14} />
          {t("ribbon.help")}
        </button>
        {/* Fullscreen *editing*: the same editor, given the whole screen for detailed work.
            Lives next to Help so it stays reachable on every ribbon tab, including the
            read-only ones where the formatting toolbar is not rendered at all. */}
        <button
          type="button"
          onClick={onToggleEditorFullscreen}
          title={editorFullscreen ? t("ribbon.exitFullscreen") : t("ribbon.fullscreen")}
          aria-label={editorFullscreen ? t("ribbon.exitFullscreen") : t("ribbon.fullscreen")}
          aria-pressed={editorFullscreen}
          className={`flex items-center rounded-lg border px-2.5 py-1.5 transition-colors ${
            editorFullscreen
              ? "border-primary-300/25 bg-primary-300/10 text-primary-300"
              : "border-transparent text-txt-3 hover:bg-ink-200 hover:text-txt-1"
          }`}
        >
          {editorFullscreen ? <Icon.Minimize size={14} /> : <Icon.Maximize size={14} />}
        </button>
      </div>
    </div>
  );
}
