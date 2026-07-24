import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { ActionMenu, Button } from "@tapizlabs/ui";
import { CARD_EDGE_GLYPH_CLASSNAME, LIST_ROW_CLASSNAME } from "../../../../../shared/components/ui/listRowStyles";
import type { PracticalActivityRowProps } from "./types";
import { formatDate } from "./utils";

export function PracticalActivityRow({
  activity,
  index,
  isEditLoading,
  isOpen,
  onOpen,
  onGrade,
  onEdit,
  onDelete,
}: PracticalActivityRowProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className={LIST_ROW_CLASSNAME}>
      <Icon.ClipboardCheck aria-hidden="true" className={CARD_EDGE_GLYPH_CLASSNAME} />
      <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
          <span className="text-xs font-semibold text-primary-300">
            A{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <button className="flex min-w-0 items-center gap-2 text-left" onClick={onOpen}>
            <Icon.ChevronDown
              size={13}
              className={`shrink-0 text-txt-4 transition-transform duration-150 ${isOpen ? "rotate-180" : "rotate-0"}`}
            />
            <span className="flex items-center gap-2">
              <span className="truncate text-base font-semibold text-txt-1 group-hover:text-primary-300">{activity.title}</span>
              <span className="rounded-full shrink-0 border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
                {activity.activityType}
              </span>
            </span>
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("practical.submissions", { count: activity.submissionCount })}
            </span>
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("practical.attachments", { count: activity.attachmentCount })}
            </span>
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("practical.uploadRange", {
                from: formatDate(activity.uploadsOpenAt),
                to: formatDate(activity.uploadsCloseAt),
              })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 lg:shrink-0 lg:self-center">
          {activity.submissionCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon.FileText size={13} />}
              onClick={onGrade}
            >
              {t("practical.gradeQuickAction")}
            </Button>
          )}
          <ActionMenu
            label={t("practical.actions")}
            icon={<Icon.Gear size={12} />}
            fullWidth
            buttonClassName="w-full sm:w-auto"
            items={[
              {
                key: "open",
                label: isOpen ? t("practical.collapse") : t("practical.open"),
                icon: isOpen ? <Icon.ChevronUp size={14} /> : <Icon.ChevronRight size={14} />,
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

