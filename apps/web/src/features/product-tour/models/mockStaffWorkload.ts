import type { DemoTranslator } from "./demoTranslator";

export type MockStaffMember = {
  id: number;
  firstName: string;
  lastName: string;
  department: string;
  subjects: number;
  students: number;
  sessionsThisWeek: number;
  loadPct: number;
};

const STAFF: [string, string, string, number, number, number, number][] = [
  ["Marko", "Ilić", "deptComputerScience", 4, 186, 11, 92],
  ["Jovana", "Simić", "deptComputerScience", 3, 142, 8, 74],
  ["Dragan", "Kostić", "deptElectrical", 2, 96, 6, 55],
  ["Tijana", "Vasić", "deptComputerScience", 3, 128, 7, 68],
  ["Nemanja", "Pavlović", "deptMechanical", 2, 74, 5, 41],
];

export function buildMockStaffWorkload(t: DemoTranslator): MockStaffMember[] {
  return STAFF.map(([firstName, lastName, departmentKey, subjects, students, sessionsThisWeek, loadPct], index) => ({
    id: index + 1,
    firstName,
    lastName,
    department: t(`demoLabels.${departmentKey}`),
    subjects,
    students,
    sessionsThisWeek,
    loadPct,
  }));
}
