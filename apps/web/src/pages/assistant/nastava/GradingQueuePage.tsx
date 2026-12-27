import { useTranslation } from "react-i18next";
import { GradingQueueList, isOverdue, useGradingQueue } from "../../../features/knowledge";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";

export default function GradingQueuePage() {
  const { t } = useTranslation("knowledge");
  const { data: items = [], isLoading } = useGradingQueue();
  const overdueCount = items.filter((item) => isOverdue(item.deadline)).length;

  return (
    <div className="w-full space-y-4">
      <ScreenTitle title={t("gradingQueue.title")} subtitle={overdueCount > 0 ? t("gradingQueue.lateCount", { count: overdueCount }) : undefined} />
      <GradingQueueList items={items} isLoading={isLoading} />
    </div>
  );
}
