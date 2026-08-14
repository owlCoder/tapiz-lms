import { useTranslation } from "react-i18next";
import { ExamPaperWorkspace } from "../../../features/exam-paper";

interface ExamPaperPageProps {
  subjectId: number;
}

export default function ExamPaperPage({ subjectId }: ExamPaperPageProps) {
  const { t } = useTranslation("subjects");
  return (
    <ExamPaperWorkspace
      subjectId={subjectId}
      labels={{
        title: t("exams.paper.title"),
        subtitle: t("exams.paper.subtitle"),
        packageTitle: t("exams.paper.packageTitle"),
        packageTitlePlaceholder: t("exams.paper.titlePlaceholder"),
        questionBank: t("exams.paper.questionBank"),
        variants: t("exams.paper.variants"),
        questions: t("exams.paper.questions"),
        questionSearch: t("exams.paper.questionSearch"),
        selectedCount: (count) => t("exams.paper.selectedCount", { count }),
        questionType: {
          single: t("exams.paper.questionType.single"),
          multiple: t("exams.paper.questionType.multiple"),
          truefalse: t("exams.paper.questionType.truefalse"),
        },
        points: t("exams.paper.points"),
        noSearchResults: t("exams.paper.noSearchResults"),
        previous: t("exams.paper.previous"),
        next: t("exams.paper.next"),
        create: t("exams.paper.create"),
        finalize: t("exams.paper.finalize"),
        draft: t("exams.paper.draft"),
        finalized: t("exams.paper.finalized"),
        emptyPackages: t("exams.paper.emptyPackages"),
        emptyQuestions: t("exams.paper.emptyQuestions"),
        blueprint: t("exams.paper.blueprint"),
        createSuccess: t("exams.paper.createSuccess"),
        createError: t("exams.paper.createError"),
        finalizeSuccess: t("exams.paper.finalizeSuccess"),
        finalizeError: t("exams.paper.finalizeError"),
        packageMeta: (questionCount, variantCount) =>
          t("exams.paper.packageMeta", { questionCount, variantCount }),
        setupTitle: t("exams.paper.setupTitle"),
        setupDescription: t("exams.paper.setupDescription"),
        examTerm: t("exams.paper.examTerm"),
        noExamTerm: t("exams.paper.noExamTerm"),
        seed: t("exams.paper.seed"),
        seedPlaceholder: t("exams.paper.seedPlaceholder"),
        seedHint: t("exams.paper.seedHint"),
        catalogTitle: t("exams.paper.catalogTitle"),
        catalogDescription: t("exams.paper.catalogDescription"),
        availableCount: (count) => t("exams.paper.availableCount", { count }),
        selectedTitle: t("exams.paper.selectedTitle"),
        selectedDescription: t("exams.paper.selectedDescription"),
        selectedEmpty: t("exams.paper.selectedEmpty"),
        selectedPoints: (points) => t("exams.paper.selectedPoints", { points }),
        editMetadata: t("exams.paper.editMetadata"),
        removeQuestion: t("exams.paper.removeQuestion"),
        metadataConfigured: t("exams.paper.metadataConfigured"),
        packagesTitle: t("exams.paper.packagesTitle"),
        packagesDescription: t("exams.paper.packagesDescription"),
        selectPackage: t("exams.paper.selectPackage"),
        requiredTitle: t("exams.paper.requiredTitle"),
        requiredBank: t("exams.paper.requiredBank"),
        requiredQuestions: t("exams.paper.requiredQuestions"),
        metadataTitle: t("exams.paper.metadataTitle"),
        metadataSubtitle: t("exams.paper.metadataSubtitle"),
        outcomePlaceholder: t("exams.paper.outcomePlaceholder"),
        topicPlaceholder: t("exams.paper.topicPlaceholder"),
        save: t("exams.paper.save"),
        cancel: t("exams.paper.cancel"),
        blueprintLabels: {
          outcomes: t("exams.paper.outcomes"),
          topics: t("exams.paper.topics"),
          difficulty: t("exams.paper.difficulty"),
          outcome: t("exams.paper.outcome"),
          topic: t("exams.paper.topic"),
          questions: t("exams.paper.questionCount"),
          points: t("exams.paper.points"),
          unspecified: t("exams.paper.unspecified"),
          summary: (questionCount, points) =>
            t("exams.paper.blueprintSummary", { questionCount, points }),
          difficulties: {
            unspecified: t("exams.paper.unspecified"),
            easy: t("exams.paper.easy"),
            medium: t("exams.paper.medium"),
            hard: t("exams.paper.hard"),
          },
        },
      }}
    />
  );
}
