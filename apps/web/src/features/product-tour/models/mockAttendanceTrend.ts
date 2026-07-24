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
  ["web", "Web Development", [94, 91, 89, 92, 88, 90, 87, 89]],
  ["db", "Databases", [88, 84, 81, 79, 76, 74, 71, 73]],
  ["algo", "Algorithms", [90, 92, 91, 93, 90, 94, 92, 95]],
];

export function buildMockAttendanceTrend(): MockTrendSubject[] {
  return SERIES.map(([id, name, values]) => ({
    id,
    name,
    points: values.map((attendancePct, index) => ({ week: index + 1, attendancePct })),
  }));
}
