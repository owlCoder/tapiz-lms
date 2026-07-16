import { useTranslation } from "react-i18next";
import { RIBBON_TABS, type RibbonTab } from "./ribbonTabTypes";

export type { RibbonTab } from "./ribbonTabTypes";
export { RIBBON_TABS } from "./ribbonTabTypes";

interface Props {
  activeTab: RibbonTab;
  onTabChange: (tab: RibbonTab) => void;
}

export function RibbonTabs({ activeTab, onTabChange }: Props) {
  const { t } = useTranslation("documents");
  return (
    <div className="flex items-end gap-4 px-3 pt-0.5 text-txt-2">
      {RIBBON_TABS.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            className={`border-b-2 pb-1.5 text-sm font-medium capitalize transition-colors ${
              isActive ? "border-primary-300 text-txt-1" : "border-transparent text-txt-2 hover:text-txt-1"
            }`}
          >
            {tab === "header" ? t("pdf.header") : tab === "footer" ? t("pdf.footer") : t(`ribbon.${tab}`)}
          </button>
        );
      })}
    </div>
  );
}
