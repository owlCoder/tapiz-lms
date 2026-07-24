export type MockDepartment = {
  id: string;
  name: string;
  assistants: number;
  subjects: number;
  students: number;
  attendanceAvg: number;
};

export function buildMockDepartments(): MockDepartment[] {
  return [
    { id: "cs", name: "Computer Science", assistants: 12, subjects: 34, students: 612, attendanceAvg: 87 },
    { id: "ee", name: "Electrical Engineering", assistants: 8, subjects: 21, students: 348, attendanceAvg: 79 },
    { id: "me", name: "Mechanical Engineering", assistants: 6, subjects: 18, students: 290, attendanceAvg: 82 },
  ];
}
