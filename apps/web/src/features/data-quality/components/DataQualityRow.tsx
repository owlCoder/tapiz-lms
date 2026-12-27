import { useTranslation } from "react-i18next";
import { Button, Check, RefreshCw, StatusBadge } from "@tapizlabs/ui";
import type { useDataQuality } from "../hooks/useDataQuality";
import { formatDateTime } from "../../../utils/date";

type Exception = NonNullable<ReturnType<typeof useDataQuality>["exceptions"]["data"]>["data"][number];

interface DataQualityRowProps {
  item: Exception;
  onUpdate: (id: number, status: "acknowledged" | "resolved") => void;
  onReopen: (id: number) => void;
}

/** One finding of a scan and what can be done about it. */
export function DataQualityRow({ item, onUpdate, onReopen }: DataQualityRowProps) {
  const { t } = useTranslation("admin");
  const open = item.status === "open" || item.status === "acknowledged";
  const severe = item.severity === "critical" || item.severity === "high";

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <div className="min-w-0 flex-1 basis-56">
        <p className="break-all font-mono text-sm font-semibold text-txt-1">{item.checkCode}</p>
        <p className="text-xs text-txt-3">
          {item.entityType} · {formatDateTime(item.lastSeenAt)}
          {item.assigneeId ? ` · ${t("centerMetrics.dataQuality.assignedTo")}` : ""}
        </p>
        <div className="mt-1.5 flex gap-1.5">
          <StatusBadge variant={severe ? "danger" : "warning"} label={item.severity} />
          <StatusBadge variant={item.status === "resolved" ? "active" : open ? "warning" : "inactive"} label={item.status} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {item.status === "open" ? (
          <Button size="sm" variant="secondary" icon={<Check size={14} />} onClick={() => onUpdate(item.id, "acknowledged")}>{t("dataQuality.actions.acknowledge")}</Button>
        ) : null}
        {open ? (
          <Button size="sm" icon={<Check size={14} />} onClick={() => onUpdate(item.id, "resolved")}>{t("dataQuality.actions.resolve")}</Button>
        ) : (
          <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={() => onReopen(item.id)}>{t("dataQuality.actions.reopen")}</Button>
        )}
      </div>
    </li>
  );
}
