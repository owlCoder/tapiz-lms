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
    <div className="group border border-border-hi bg-ink-300 px-4 py-3 transition-colors hover:border-primary-300/40 hover:bg-ink-200">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <span className="font-mono text-xs font-semibold text-primary-300">
            A{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <button className="min-w-0 text-left" onClick={onOpen}>
            <span className="flex items-center gap-2">
              <span className="truncate text-base font-semibold text-txt-1 group-hover:text-primary-300">{activity.title}</span>
              <span className="shrink-0 border border-border-hi bg-ink-400 px-1.5 py-0.5 font-mono text-[10px] text-txt-3">
                {activity.activityType}
              </span>
            </span>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-txt-4">
            <span>{t("practical.submissions", { count: activity.submissionCount })}</span>
            <span className="text-border-hi">•</span>
            <span>{t("practical.attachments", { count: activity.attachmentCount })}</span>
            <span className="text-border-hi">•</span>
            <span>
              {t("practical.uploadRange", {
                from: formatDate(activity.uploadsOpenAt),
                to: formatDate(activity.uploadsCloseAt),
              })}
            </span>
          </div>
        </div>

        <div className="lg:shrink-0 lg:self-center">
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

