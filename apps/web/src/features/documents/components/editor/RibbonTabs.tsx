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
    <div className="flex items-end gap-4 px-3 pt-0.5" style={{ color: "var(--color-txt-2)" }}>
      {RIBBON_TABS.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            className="pb-1.5 text-sm font-medium capitalize transition-opacity"
            style={{
              color: isActive ? "var(--color-txt-1)" : "var(--color-txt-2)",
              borderBottom: isActive ? "3px solid var(--color-primary-300)" : "3px solid transparent",
            }}
          >
            {tab === "header" ? t("pdf.header") : tab === "footer" ? t("pdf.footer") : t(`ribbon.${tab}`)}
          </button>
        );
      })}
    </div>
  );
}
