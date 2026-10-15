import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { ClipboardCheck, Clock, InfoBanner, Layers, Surface } from "@tapizlabs/ui";
import { GradingQueueList, isOverdue, useGradingQueue } from "../../../features/knowledge";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function GradingQueuePage() {
  const { t } = useTranslation("knowledge");
  const { data: items = [], isLoading } = useGradingQueue();
  const overdueCount = items.reduce((count, item) => count + (isOverdue(item.deadline) ? 1 : 0), 0);
  const subjectCount = new Set(items.map((item) => item.subjectId)).size;

  return (
    <PlanGate feature="quizzes" header={{ icon: <ClipboardCheck size={20} />, title: t("gradingQueue.title"), subtitle: t("gradingQueue.subtitle", { count: items.length }) }}>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        <PageHeader
          icon={<ClipboardCheck size={20} />}
          title={t("gradingQueue.title")}
          subtitle={t("gradingQueue.subtitle", { count: items.length })}
          aside={<InfoBanner text={t("gradingQueue.info")} />}
        />

        <Surface padding="md" className="relative overflow-hidden">
          <ClipboardCheck
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -right-8 h-36 w-36 rotate-12 text-primary-300 opacity-[0.045]"
          />
          <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-ink-100/42 px-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300">
                <ClipboardCheck size={17} />
              </span>
              <div>
                <p className="text-xl font-semibold tabular-nums text-txt-1">{items.length}</p>
                <p className="text-xs text-txt-3">{t("gradingQueue.summary.ungraded")}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-ink-100/42 px-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300">
                <Layers size={17} />
              </span>
              <div>
                <p className="text-xl font-semibold tabular-nums text-txt-1">{subjectCount}</p>
                <p className="text-xs text-txt-3">{t("gradingQueue.summary.subjects")}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-warn/20 bg-warn/5 px-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-warn/25 bg-warn/8 text-warn">
                <Clock size={17} />
              </span>
              <div>
                <p className="text-xl font-semibold tabular-nums text-txt-1">{overdueCount}</p>
                <p className="text-xs text-txt-3">{t("gradingQueue.summary.overdue")}</p>
              </div>
            </div>
          </div>
        </Surface>

        <GradingQueueList items={items} isLoading={isLoading} />
      </div>
    </PlanGate>
  );
}
