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
  ["Faculty of Technical Sciences", "University of Novi Sad", "institution", 9, 4, 1250, true],
  ["Faculty of Organizational Sciences", "University of Belgrade", "pro", 5, 2, 610, true],
  ["Faculty of Medicine", "University of Niš", "starter", 3, 1, 148, true],
  ["Faculty of Economics", "University of Kragujevac", "pro", 4, 2, 392, false],
];

export function buildMockAdminFaculties(): MockAdminFaculty[] {
  return FACULTIES.map(([name, university, plan, departments, managers, students, isActive], index) => ({
    id: index + 1,
    name,
    university,
    plan,
    departments,
    managers,
    students,
    isActive,
  }));
}
