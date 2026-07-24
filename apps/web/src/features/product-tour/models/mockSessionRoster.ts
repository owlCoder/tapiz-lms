export type MockRosterStudent = {
  id: number;
  firstName: string;
  lastName: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  present: boolean;
};

const STUDENTS: [string, string, string, number, number, boolean][] = [
  ["Ana", "Petrović", "SI", 45, 2022, true],
  ["Miloš", "Jovanović", "SI", 47, 2022, true],
  ["Jelena", "Nikolić", "RN", 12, 2023, true],
  ["Stefan", "Marković", "SI", 51, 2022, false],
  ["Ivana", "Đorđević", "RN", 18, 2023, true],
  ["Nikola", "Stojanović", "SI", 63, 2021, false],
  ["Marija", "Lazarević", "RN", 24, 2023, true],
  ["Luka", "Ristić", "SI", 58, 2022, true],
];

export function buildMockSessionRoster(): MockRosterStudent[] {
  return STUDENTS.map(([firstName, lastName, smer, indexNumber, enrollmentYear, present], index) => ({
    id: index + 1,
    firstName,
    lastName,
    smer,
    indexNumber,
    enrollmentYear,
    present,
  }));
}
