import { useTranslation } from "react-i18next";

export type DocumentsTab = "mine" | "shared";

interface Props {
  active: DocumentsTab;
  sharedBadge: number;
  onChange: (tab: DocumentsTab) => void;
}

/** Google-Drive-style tab switch: "My documents" / "Shared with me" (with unseen badge). */
export function DocumentsTabs({ active, sharedBadge, onChange }: Props) {
  const { t } = useTranslation("documents");

  const tab = (key: DocumentsTab, label: string, badge?: number) => {
    const isActive = active === key;
    return (
      <button
        type="button"
        onClick={() => onChange(key)}
        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors"
        style={{
          color: isActive ? "var(--color-primary-300)" : "var(--color-txt-3)",
          borderBottom: isActive ? "2px solid var(--color-primary-300)" : "2px solid transparent",
        }}
      >
        {label}
        {!!badge && badge > 0 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: "var(--color-primary-300)", color: "var(--color-ink-400)" }}>
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-1" style={{ borderBottom: "1px solid var(--color-border)" }}>
      {tab("mine", t("tabs.mine"))}
      {tab("shared", t("tabs.shared"), sharedBadge)}
    </div>
  );
}
