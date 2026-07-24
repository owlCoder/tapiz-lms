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
  ["Marko", "Ilić", "Computer Science", 4, 186, 11, 92],
  ["Jovana", "Simić", "Computer Science", 3, 142, 8, 74],
  ["Dragan", "Kostić", "Electrical Engineering", 2, 96, 6, 55],
  ["Tijana", "Vasić", "Computer Science", 3, 128, 7, 68],
  ["Nemanja", "Pavlović", "Mechanical Engineering", 2, 74, 5, 41],
];

export function buildMockStaffWorkload(): MockStaffMember[] {
  return STAFF.map(([firstName, lastName, department, subjects, students, sessionsThisWeek, loadPct], index) => ({
    id: index + 1,
    firstName,
    lastName,
    department,
    subjects,
    students,
    sessionsThisWeek,
    loadPct,
  }));
}
