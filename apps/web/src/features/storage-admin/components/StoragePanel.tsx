import type { ReactNode } from "react";
import { EmptyState, Panel, Server } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

interface StoragePanelProps {
  title: string;
  icon: ReactNode;
  count?: number;
  loading: boolean;
  /** The storage service did not answer. */
  failed: boolean;
  empty: boolean;
  emptyTitle: string;
  emptyHint?: string;
  /** A button in the panel header. */
  action?: ReactNode;
  /** The name the page help points at. */
  help?: string;
  children: ReactNode;
}

/** A list from the storage service, with its loading, empty and unreachable states. */
export function StoragePanel({ title, icon, count, loading, failed, empty, emptyTitle, emptyHint, action, help = "table", children }: StoragePanelProps) {
  const { t } = useTranslation("storageAdmin");

  return (
    <div data-help={help} className="min-w-0">
      <Panel title={title} icon={icon} count={count} action={action}>
        {loading ? (
          <PageLoadingState size="compact" />
        ) : failed || empty ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState
              size="compact"
              surface={false}
              icon={failed ? <Server size={20} /> : icon}
              title={failed ? t("shared.unavailable") : emptyTitle}
              description={failed ? t("shared.unavailableHint") : emptyHint}
            />
          </div>
        ) : (
          <ul>{children}</ul>
        )}
      </Panel>
    </div>
  );
}
