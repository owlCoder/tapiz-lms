import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

export type DocumentsTab = "mine" | "shared";

interface Props {
  active: DocumentsTab;
  sharedBadge: number;
  onChange: (tab: DocumentsTab) => void;
}

/** Google-Drive-style tab switch: "My documents" / "Shared with me" (with unseen badge). */
export function DocumentsTabs({ active, sharedBadge, onChange }: Props) {
  const { t } = useTranslation("documents");

  const tab = (key: DocumentsTab, label: string, icon: React.ReactNode, badge?: number) => {
    const isActive = active === key;
    return (
      <button
        type="button"
        onClick={() => onChange(key)}
        className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium transition-all"
        style={{
          color: isActive ? "#f8fafc" : "var(--color-txt-3)",
          background: isActive ? "#0d1219" : "transparent",
          border: isActive ? "1px solid rgba(255,255,255,0.05)" : "1px solid transparent",
          boxShadow: isActive ? "0 0 0 1px rgba(255,255,255,0.015) inset" : "none",
        }}
      >
        <span style={{ color: isActive ? "#f8fafc" : "var(--color-txt-4)" }}>{icon}</span>
        <span className="truncate">{label}</span>
        {!!badge && badge > 0 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: "var(--color-primary-300)", color: "#04131a" }}>
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="inline-flex items-center gap-1 p-1"
      style={{ background: "#151b24", border: "1px solid rgba(255,255,255,0.05)", boxShadow: "0 12px 24px rgba(15, 23, 42, 0.14)" }}
    >
      {tab("mine", t("tabs.mine"), <Icon.FileText size={14} />)}
      {tab("shared", t("tabs.shared"), <Icon.Users size={14} />, sharedBadge)}
    </div>
  );
}
