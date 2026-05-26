import { useTranslation } from "react-i18next";
import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { SectionHeader } from "../../../dashboard/components/SectionHeader";
import {
  DrawnQuestionsList,
  ExamDrawControls,
  ExamDrawEmptyState,
  ExamDrawLoadingState,
  TagDistributionPanel,
  useExamDrawManager,
} from "./exam-draw-view";

interface ExamDrawViewProps {
  subjectId: number;
}

export function ExamDrawView({ subjectId }: ExamDrawViewProps) {
  const { t } = useTranslation("knowledge");
  const manager = useExamDrawManager({
    subjectId,
    errorMessage: t("examDraw.errorDraw"),
  });

  if (manager.banksLoading) return <ExamDrawLoadingState />;
  if (manager.banks.length === 0) return <ExamDrawEmptyState message={t("examDraw.noBanks")} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <SectionHeader num="01" title={t("examDraw.sections.basicDraw")} />
        <ExamDrawControls
          t={t}
          banks={manager.banks}
          activeBankId={manager.activeBankId}
          activeBankQuestionCount={manager.maxCount}
          count={manager.count}
          loading={manager.loading}
          hasDrawn={Boolean(manager.drawn)}
          onSelectBank={manager.selectBank}
          onCountChange={manager.setSafeCount}
          onDraw={() => void manager.drawRandomQuestions()}
          onReset={manager.resetInputs}
        />
      </div>

      <div>
        <SectionHeader num="02" title={t("examDraw.sections.byTags")} />
        <TagDistributionPanel
          t={t}
          bankTags={manager.bankTags}
          loading={manager.loading}
          tagDistribution={manager.tagDistribution}
          onTagDistributionChange={manager.setTagDistribution}
          onApply={() => void manager.drawByTagDistribution()}
          onReset={manager.resetInputs}
        />
      </div>

      <FormError message={manager.error ?? ""} />

      {manager.drawn && (
        <div>
          <SectionHeader num="03" title={t("examDraw.sections.drawn")} />
          <DrawnQuestionsList t={t} drawn={manager.drawn} />
        </div>
      )}
    </div>
  );
}
