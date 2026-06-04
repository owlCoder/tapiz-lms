import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { ActionMenu } from "@tapizlabs/ui";
import type { PracticalActivityRowProps } from "./types";
import { formatDate } from "./utils";

export function PracticalActivityRow({
  activity,
  index,
  isEditLoading,
  onOpen,
  onEdit,
  onDelete,
}: PracticalActivityRowProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <span className="font-mono text-xs font-semibold text-primary-300">
            A{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <p className="text-sm font-semibold text-txt-1">{activity.title}</p>
            <span className="border border-border-hi bg-ink-400 px-1.5 py-0.5 font-mono text-[10px] text-txt-3">
              {activity.activityType}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-txt-4">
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

        <div className="sm:self-start">
          <ActionMenu
            label={t("practical.actions")}
            icon={<Icon.Gear size={12} />}
            fullWidth
            buttonClassName="w-full sm:w-auto"
            items={[
              {
                key: "open",
                label: t("practical.open"),
                icon: <Icon.ChevronRight size={14} />,
                onSelect: onOpen,
              },
              {
                key: "edit",
                label: t("practical.edit"),
                icon: <Icon.Edit size={14} />,
                loading: isEditLoading,
                onSelect: onEdit,
              },
              {
                key: "delete",
                label: t("practical.delete"),
                icon: <Icon.Trash size={14} />,
                danger: true,
                onSelect: onDelete,
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

