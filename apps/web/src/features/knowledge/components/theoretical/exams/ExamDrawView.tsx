import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, FieldLabel, FormError, GraduationCap, Select } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { DrawnQuestionsList, ExamDrawControls, TagDistributionPanel, useExamDrawManager } from "./exam-draw-view";

interface ExamDrawViewProps {
  subjectId: number;
}

type DrawMode = "random" | "tags";

const card = "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

/** What to draw on the left, the drawn questions on the right. */
export function ExamDrawView({ subjectId }: ExamDrawViewProps) {
  const { t } = useTranslation("knowledge");
  const [mode, setMode] = useState<DrawMode>("random");
  const manager = useExamDrawManager({
    subjectId,
    errorMessage: t("examDraw.errorDraw"),
  });

  if (manager.banksLoading) return <PageLoadingState />;
  if (manager.banks.length === 0) return <EmptyState icon={<GraduationCap />} title={t("examDraw.noBanks")} />;

  return (
    <div className="grid gap-3 lg:h-[clamp(28rem,calc(100svh-15rem),90rem)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className={`${card} overflow-y-auto p-4`}>
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="draw-mode">{t("examDraw.modeLabel")}</FieldLabel>
            <Select id="draw-mode" value={mode} onChange={(event) => setMode(event.target.value as DrawMode)}>
              <option value="random">{t("examDraw.modeRandom")}</option>
              <option value="tags">{t("examDraw.modeTags")}</option>
            </Select>
          </div>
          <ExamDrawControls
            t={t}
            banks={manager.banks}
            activeBankId={manager.activeBankId}
            activeBankQuestionCount={manager.maxCount}
            count={manager.count}
            showCount={mode === "random"}
            loading={manager.loading}
            hasDrawn={Boolean(manager.drawn)}
            onSelectBank={manager.selectBank}
            onCountChange={manager.setSafeCount}
            onDraw={() => void (mode === "random" ? manager.drawRandomQuestions() : manager.drawByTagDistribution())}
            onReset={manager.resetInputs}
          >
            {mode === "tags" && (
              <TagDistributionPanel
                t={t}
                bankTags={manager.bankTags}
                tagDistribution={manager.tagDistribution}
                onTagDistributionChange={manager.setTagDistribution}
              />
            )}
          </ExamDrawControls>
          <FormError message={manager.error ?? ""} />
        </div>
      </div>

      <div className={card}>
        {manager.drawn ? (
          <DrawnQuestionsList t={t} drawn={manager.drawn} />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState size="compact" surface={false} icon={<GraduationCap />} title={t("examDraw.resultTitle")} description={t("examDraw.resultHint")} />
          </div>
        )}
      </div>
    </div>
  );
}
