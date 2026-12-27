import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, ChevronLeft, ChevronRight, History, Input } from "@tapizlabs/ui";
import { useStorageAudit } from "../hooks/useStorageAudit";
import { StorageAuditList } from "./StorageAuditList";

const FIELDS = ["scope", "actor", "action"] as const;

/** Who changed which storage rule and when. */
export function StorageHistoryDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("storageAdmin");
  const [filters, setFilters] = useState({ scope: "", actor: "", action: "" });
  const { entries, isLoading, isError, hasNext, hasPrev, goNext, goPrev, resetPaging } = useStorageAudit({
    scope: filters.scope || undefined,
    actor: filters.actor || undefined,
    action: filters.action || undefined,
  });

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="2xl"
      icon={<History size={18} />}
      title={t("audit.title")}
      subtitle={t("audit.retentionNote")}
      xShown
      closeLabel={t("shared.cancel")}
      footer={hasPrev || hasNext ? (
        <>
          <Button variant="secondary" icon={<ChevronLeft size={15} />} disabled={!hasPrev} onClick={goPrev}>{t("audit.pagination.prev")}</Button>
          <Button variant="secondary" icon={<ChevronRight size={15} />} disabled={!hasNext} onClick={goNext}>{t("audit.pagination.next")}</Button>
        </>
      ) : undefined}
    >
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        {FIELDS.map((key) => (
          <Input
            key={key}
            aria-label={t(`audit.filter.${key}Placeholder`)}
            placeholder={t(`audit.filter.${key}Placeholder`)}
            value={filters[key]}
            onChange={(e) => {
              setFilters({ ...filters, [key]: e.target.value });
              resetPaging();
            }}
          />
        ))}
      </div>
      <StorageAuditList entries={entries} loading={isLoading} failed={isError} />
    </BaseModal>
  );
}
