import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { InfoBanner } from "@tapizlabs/ui";
import { ClipboardCheck } from "@tapizlabs/ui";
import { GradingQueueList, useGradingQueue } from "../../../features/knowledge";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function GradingQueuePage() {
  const { t } = useTranslation("knowledge");
  const { data: items = [] } = useGradingQueue();

  return (
    <PlanGate feature="quizzes">
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        <PageHeader
          icon={<ClipboardCheck size={18} className="text-primary-300 mt-1" />}
          title={t("gradingQueue.title")}
          subtitle={t("gradingQueue.subtitle", { count: items.length })}
        />
        <InfoBanner text={t("gradingQueue.info")} />
        <GradingQueueList />
      </div>
    </PlanGate>
  );
}
