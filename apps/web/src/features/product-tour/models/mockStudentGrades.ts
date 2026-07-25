import type { DemoTranslator } from "./demoTranslator";

export type MockGradeEntry = {
  id: number;
  name: string;
  value: number;
  maxPoints: number;
  passThreshold: number | null;
};

export type MockGradedSubject = {
  id: string;
  code: string;
  name: string;
  entries: MockGradeEntry[];
};

export function buildMockGradedSubjects(t: DemoTranslator): MockGradedSubject[] {
  return [
    {
      id: "web",
      code: "WD-301",
      name: t("demoLabels.sheetSubject"),
      entries: [
        { id: 1, name: t("demoLabels.gradeLabWork"), value: 28, maxPoints: 30, passThreshold: 15 },
        { id: 2, name: t("demoLabels.sheetMidterm"), value: 17, maxPoints: 20, passThreshold: 10 },
        { id: 3, name: t("demoLabels.sheetProject"), value: 24, maxPoints: 30, passThreshold: 15 },
        { id: 4, name: t("demoLabels.gradeFinalExam"), value: 16, maxPoints: 20, passThreshold: 10 },
      ],
    },
    {
      id: "db",
      code: "DB-204",
      name: t("demoLabels.subjectDatabases"),
      entries: [
        { id: 5, name: t("demoLabels.gradePractice"), value: 22, maxPoints: 25, passThreshold: 12 },
        { id: 6, name: t("demoLabels.sheetMidterm"), value: 13, maxPoints: 25, passThreshold: 12 },
        { id: 7, name: t("demoLabels.gradeFinalExam"), value: 34, maxPoints: 50, passThreshold: 25 },
      ],
    },
    {
      id: "algo",
      code: "ALG-102",
      name: t("demoLabels.subjectAlgorithms"),
      entries: [
        { id: 8, name: t("demoLabels.gradeHomework"), value: 18, maxPoints: 20, passThreshold: 10 },
        { id: 9, name: t("demoLabels.sheetMidterm"), value: 24, maxPoints: 40, passThreshold: 20 },
        { id: 10, name: t("demoLabels.gradeFinalExam"), value: 31, maxPoints: 40, passThreshold: 20 },
      ],
    },
  ];
}
