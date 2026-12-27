import type { TFunction } from "i18next";

/** The words the blueprint and the question dialog share. */
export const blueprintLabels = (t: TFunction) => ({
  outcomes: t("exams.paper.outcomes"),
  topics: t("exams.paper.topics"),
  difficulty: t("exams.paper.difficulty"),
  outcome: t("exams.paper.outcome"),
  topic: t("exams.paper.topic"),
  questions: t("exams.paper.questionCount"),
  points: t("exams.paper.points"),
  unspecified: t("exams.paper.unspecified"),
  summary: (questionCount: number, points: number) => t("exams.paper.blueprintSummary", { questionCount, points }),
  difficulties: {
    unspecified: t("exams.paper.unspecified"),
    easy: t("exams.paper.easy"),
    medium: t("exams.paper.medium"),
    hard: t("exams.paper.hard"),
  },
});
