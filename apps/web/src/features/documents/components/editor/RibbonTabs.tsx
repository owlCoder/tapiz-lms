import { useTranslation } from "react-i18next";
import { RIBBON_TABS, DISABLED_TABS, type RibbonTab } from "./ribbonTabTypes";

export type { RibbonTab } from "./ribbonTabTypes";
export { RIBBON_TABS, DISABLED_TABS } from "./ribbonTabTypes";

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
        const disabled = DISABLED_TABS.includes(tab);
        return (
          <button
            key={tab}
            type="button"
            disabled={disabled}
            onClick={() => !disabled && onTabChange(tab)}
            className="pb-1.5 text-sm font-medium capitalize transition-opacity"
            style={{
              // TODO: remove reduced-opacity disabled styling once these tabs are implemented in v2.
              color: disabled ? "var(--color-txt-4)" : isActive ? "var(--color-txt-1)" : "var(--color-txt-2)",
              opacity: disabled ? 0.46 : 1,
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
