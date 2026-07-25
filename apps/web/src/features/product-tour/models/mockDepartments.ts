import type { DemoTranslator } from "./demoTranslator";

export type MockDepartment = {
  id: string;
  name: string;
  assistants: number;
  subjects: number;
  students: number;
  attendanceAvg: number;
};

export function buildMockDepartments(t: DemoTranslator): MockDepartment[] {
  return [
    { id: "cs", name: t("demoLabels.deptComputerScience"), assistants: 12, subjects: 34, students: 612, attendanceAvg: 87 },
    { id: "ee", name: t("demoLabels.deptElectrical"), assistants: 8, subjects: 21, students: 348, attendanceAvg: 79 },
    { id: "me", name: t("demoLabels.deptMechanical"), assistants: 6, subjects: 18, students: 290, attendanceAvg: 82 },
  ];
}
