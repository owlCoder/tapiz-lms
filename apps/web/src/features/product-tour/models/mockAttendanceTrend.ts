import type { DemoTranslator } from "./demoTranslator";

export type MockTrendPoint = {
  week: number;
  attendancePct: number;
};

export type MockTrendSubject = {
  id: string;
  name: string;
  points: MockTrendPoint[];
};

const SERIES: [string, string, number[]][] = [
  ["web", "sheetSubject", [94, 91, 89, 92, 88, 90, 87, 89]],
  ["db", "subjectDatabases", [88, 84, 81, 79, 76, 74, 71, 73]],
  ["algo", "subjectAlgorithms", [90, 92, 91, 93, 90, 94, 92, 95]],
];

export function buildMockAttendanceTrend(t: DemoTranslator): MockTrendSubject[] {
  return SERIES.map(([id, nameKey, values]) => ({
    id,
    name: t(`demoLabels.${nameKey}`),
    points: values.map((attendancePct, index) => ({ week: index + 1, attendancePct })),
  }));
}
