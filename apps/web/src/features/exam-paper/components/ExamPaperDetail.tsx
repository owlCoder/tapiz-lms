import { useTranslation } from "react-i18next";
import { Button, Check, StatusBadge } from "@tapizlabs/ui";
import { DetailPane } from "../../../shared/components/ui/DetailPane";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../shared/hooks/useToast";
import { useExamPaperPackage, useFinalizeExamPaperPackage } from "../hooks/useExamPaper";
import { blueprintLabels } from "../labels";
import { AssessmentBlueprintSummary } from "./AssessmentBlueprintSummary";

interface ExamPaperDetailProps {
  subjectId: number;
  packageId: number;
  title: string;
  onBack: () => void;
}

/** One package: what it covers, and locking it. */
export function ExamPaperDetail({ subjectId, packageId, title, onBack }: ExamPaperDetailProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { data: paper } = useExamPaperPackage(packageId);
  const finalize = useFinalizeExamPaperPackage(subjectId);

  const lock = () => finalize.mutate(packageId, {
    onSuccess: () => showToast(t("exams.paper.finalizeSuccess"), true),
    onError: () => showToast(t("exams.paper.finalizeError"), false),
  });

  return (
    <DetailPane
      title={title}
      back={{ label: t("exams.backToList"), onBack }}
      meta={paper && (
        <>
          <StatusBadge variant={paper.status === "finalized" ? "success" : "default"} label={paper.status === "finalized" ? t("exams.paper.finalized") : t("exams.paper.draft")} />
          <span>{t("exams.paper.packageMeta", { questionCount: paper.questions.length, variantCount: paper.variantCount })}</span>
        </>
      )}
      actions={paper?.status === "draft"
        ? <Button size="sm" icon={<Check size={14} />} loading={finalize.isPending} onClick={lock}>{t("exams.paper.finalize")}</Button>
        : undefined}
    >
      {paper
        ? <AssessmentBlueprintSummary blueprint={paper.blueprint} title={t("exams.paper.blueprint")} labels={blueprintLabels(t)} />
        : <PageLoadingState />}
    </DetailPane>
  );
}
