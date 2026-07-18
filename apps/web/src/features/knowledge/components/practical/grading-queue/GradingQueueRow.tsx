import { useTranslation } from "react-i18next";
import { Button, Badge } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { GradingQueueRowProps } from "./types";
import { formatQueueDate, isOverdue } from "./utils";

export function GradingQueueRow({ item, onOpen }: GradingQueueRowProps) {
  const { t } = useTranslation("knowledge");
  const overdue = isOverdue(item.deadline);

  return (
    <div className="rounded-lg group flex flex-col gap-3 border border-border-hi bg-ink-300 px-4 py-3 transition-colors hover:border-primary-300/40 hover:bg-ink-200 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary-300/15 bg-tint-lavender">
          <Icon.FileText size={15} className="text-primary-300" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold text-txt-1 group-hover:text-primary-300">{item.studentName}</span>
            <span className="rounded-full shrink-0 border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
              {item.subjectName}
            </span>
            {overdue && (
              <Badge variant="danger">
                {t("gradingQueue.overdue")}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-txt-4">{item.activityTitle}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
              {t("gradingQueue.submittedAt", { date: formatQueueDate(item.submittedAt) })}
            </span>
            {item.deadline && (
              <span className="rounded-full border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
                {t("gradingQueue.deadline", { date: formatQueueDate(item.deadline) })}
              </span>
            )}
          </div>
        </div>
      </div>

      <Button
        size="sm"
        variant="secondary"
        className="shrink-0 whitespace-nowrap"
        icon={<Icon.ChevronRight size={13} />}
        onClick={() => onOpen(item)}
      >
        {t("gradingQueue.grade")}
      </Button>
    </div>
  );
}
