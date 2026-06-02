import { useTranslation } from "react-i18next";
import * as Icon from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import type { PracticalActivityRowProps } from "./types";
import { formatDate } from "./utils";

export function PracticalActivityRow({
  activity,
  isEditLoading,
  onOpen,
  onEdit,
  onDelete,
}: PracticalActivityRowProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="border border-[var(--color-border-hi)] border-t-2 border-t-[var(--color-primary-300)] bg-[var(--color-ink-300)] px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
            <Icon.FileUpload size={15} className="text-primary-300" />
          </div>

          <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <p className="text-sm font-semibold text-[var(--color-txt-1)]">{activity.title}</p>
            <span className="border border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-txt-3)]">
              {activity.activityType}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[var(--color-txt-4)]">
            <span>{t("practical.submissions", { count: activity.submissionCount })}</span>
            <span>{t("practical.attachments", { count: activity.attachmentCount })}</span>
            <span>
              {t("practical.uploadRange", {
                from: formatDate(activity.uploadsOpenAt),
                to: formatDate(activity.uploadsCloseAt),
              })}
            </span>
          </div>
        </div>
        </div>
        <div className="shrink-0 flex items-center gap-1.5">
          <Button
            size="xs"
            variant="ghost"
            icon={<Icon.ChevronRight size={12} />}
            onClick={onOpen}
            title={t("practical.open")}
          />
          <Button
            size="xs"
            variant="ghost"
            icon={isEditLoading ? undefined : <Icon.Edit size={12} />}
            loading={isEditLoading}
            onClick={onEdit}
            title={t("practical.edit")}
          />
          <Button
            size="xs"
            variant="outline-danger"
            icon={<Icon.Trash size={12} />}
            onClick={onDelete}
            title={t("practical.delete")}
          />
        </div>
      </div>
    </div>
  );
}
