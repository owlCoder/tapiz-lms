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

export function buildMockGradedSubjects(): MockGradedSubject[] {
  return [
    {
      id: "web",
      code: "WD-301",
      name: "Web Development",
      entries: [
        { id: 1, name: "Lab work", value: 28, maxPoints: 30, passThreshold: 15 },
        { id: 2, name: "Midterm", value: 17, maxPoints: 20, passThreshold: 10 },
        { id: 3, name: "Project", value: 24, maxPoints: 30, passThreshold: 15 },
        { id: 4, name: "Final exam", value: 16, maxPoints: 20, passThreshold: 10 },
      ],
    },
    {
      id: "db",
      code: "DB-204",
      name: "Databases",
      entries: [
        { id: 5, name: "Practice tasks", value: 22, maxPoints: 25, passThreshold: 12 },
        { id: 6, name: "Midterm", value: 13, maxPoints: 25, passThreshold: 12 },
        { id: 7, name: "Final exam", value: 34, maxPoints: 50, passThreshold: 25 },
      ],
    },
    {
      id: "algo",
      code: "ALG-102",
      name: "Algorithms and Data Structures",
      entries: [
        { id: 8, name: "Homework", value: 18, maxPoints: 20, passThreshold: 10 },
        { id: 9, name: "Midterm", value: 24, maxPoints: 40, passThreshold: 20 },
        { id: 10, name: "Final exam", value: 31, maxPoints: 40, passThreshold: 20 },
      ],
    },
  ];
}
