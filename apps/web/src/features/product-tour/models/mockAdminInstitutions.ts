import type { DemoTranslator } from "./demoTranslator";

export type MockAdminFaculty = {
  id: number;
  name: string;
  university: string;
  plan: "starter" | "pro" | "institution";
  departments: number;
  managers: number;
  students: number;
  isActive: boolean;
};

const FACULTIES: [string, string, MockAdminFaculty["plan"], number, number, number, boolean][] = [
  ["institutionFts", "universityNoviSad", "institution", 9, 4, 1250, true],
  ["institutionFon", "universityBelgrade", "pro", 5, 2, 610, true],
  ["institutionMed", "universityNis", "starter", 3, 1, 148, true],
  ["institutionEcon", "universityKragujevac", "pro", 4, 2, 392, false],
];

export function buildMockAdminFaculties(t: DemoTranslator): MockAdminFaculty[] {
  return FACULTIES.map(([nameKey, universityKey, plan, departments, managers, students, isActive], index) => ({
    id: index + 1,
    name: t(`demoLabels.${nameKey}`),
    university: t(`demoLabels.${universityKey}`),
    plan,
    departments,
    managers,
    students,
    isActive,
  }));
}
