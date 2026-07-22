import { useTranslation } from "react-i18next";
import { Button, Badge } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { GradingQueueRowProps } from "./types";
import { formatQueueDate, isOverdue } from "./utils";

export function GradingQueueRow({ item, onOpen }: GradingQueueRowProps) {
  const { t } = useTranslation("knowledge");
  const overdue = isOverdue(item.deadline);

  return (
    <article className="group relative flex min-h-48 flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.07)] transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary-300/24 hover:bg-ink-200 [content-visibility:auto] [contain-intrinsic-size:192px]">
      <Icon.FileText
        aria-hidden="true"
        className="pointer-events-none absolute -right-5 -top-7 size-28 rotate-12 text-primary-300 opacity-[0.045]"
      />

      <div className="relative flex min-w-0 items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300">
          <Icon.FileText size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-txt-1 transition-colors group-hover:text-primary-300">
              {item.studentName}
            </h3>
            {overdue ? <Badge variant="danger">{t("gradingQueue.overdue")}</Badge> : null}
          </div>
          <p className="mt-1 truncate text-sm text-txt-3">{item.activityTitle}</p>
          <span className="mt-2 inline-flex rounded-lg border border-primary-300/14 bg-primary-300/6 px-2.5 py-1 text-xs font-medium text-primary-300">
            {item.subjectName}
          </span>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-xl border border-border/55 bg-ink-100/42 px-3 py-2.5 text-xs text-txt-3">
          <Icon.FileUpload size={14} className="shrink-0 text-primary-300" />
          <span className="truncate">{t("gradingQueue.submittedAt", { date: formatQueueDate(item.submittedAt) })}</span>
        </div>
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs ${overdue ? "border-danger/20 bg-danger/5 text-danger" : "border-border/55 bg-ink-100/42 text-txt-3"}`}>
          <Icon.Clock size={14} className="shrink-0" />
          <span className="truncate">
            {item.deadline
              ? t("gradingQueue.deadline", { date: formatQueueDate(item.deadline) })
              : t("gradingQueue.noDeadline")}
          </span>
        </div>
      </div>

      <div className="relative mt-auto flex justify-end pt-4">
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
    </article>
  );
}
