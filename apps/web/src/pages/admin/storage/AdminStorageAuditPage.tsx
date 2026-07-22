import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, History, ChevronLeft, ChevronRight } from "@tapizlabs/ui";
import { InfoBanner } from "../../../features/admin";
import { useStorageAudit, StorageAuditTable } from "../../../features/storage-admin";

export default function AdminStorageAuditPage() {
  const { t } = useTranslation("storageAdmin");
  const [scope, setScope] = useState("");
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");

  const { entries, isLoading, hasNext, hasPrev, goNext, goPrev, resetPaging } = useStorageAudit({
    scope: scope || undefined,
    actor: actor || undefined,
    action: action || undefined,
  });

  const inputClass = "h-8 px-2 text-xs bg-ink-200 border border-border text-txt-2 rounded focus:outline-none w-40";

  const applyFilter = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    resetPaging();
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<History size={18} />}
        title={t("audit.title")}
        subtitle={t("audit.subtitle")}
        aside={<InfoBanner text={t("audit.retentionNote")} />}
      />

      <div className="flex items-center gap-3 flex-wrap">
        <input className={inputClass} placeholder={t("audit.filter.scopePlaceholder")} value={scope} onChange={(e) => applyFilter(setScope)(e.target.value)} />
        <input className={inputClass} placeholder={t("audit.filter.actorPlaceholder")} value={actor} onChange={(e) => applyFilter(setActor)(e.target.value)} />
        <input className={inputClass} placeholder={t("audit.filter.actionPlaceholder")} value={action} onChange={(e) => applyFilter(setAction)(e.target.value)} />
      </div>

      <StorageAuditTable entries={entries} isLoading={isLoading} />

      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <Button variant="secondary" size="sm" icon={<ChevronLeft size={13} />} disabled={!hasPrev} onClick={goPrev}>
          {t("audit.pagination.prev")}
        </Button>
        <Button variant="secondary" size="sm" icon={<ChevronRight size={13} />} disabled={!hasNext} onClick={goNext}>
          {t("audit.pagination.next")}
        </Button>
      </div>
    </div>
  );
}
