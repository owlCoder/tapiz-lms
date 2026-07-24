import type { Attendance } from "../../../shared/models/Attendance";

const STUDENT = { id: 1, firstName: "Ana", lastName: "Petrović", indexNumber: 45, smer: "SI", enrollmentYear: 2022, grupa: 1 };
const ASSISTANT = { id: 9, firstName: "Marko", lastName: "Ilić" };

const SESSIONS: { sessionNumber: number; sessionType: string; daysAgo: number }[] = [
  { sessionNumber: 1, sessionType: "Predavanja", daysAgo: 42 },
  { sessionNumber: 1, sessionType: "Računarske vežbe", daysAgo: 41 },
  { sessionNumber: 2, sessionType: "Predavanja", daysAgo: 35 },
  { sessionNumber: 2, sessionType: "Računarske vežbe", daysAgo: 34 },
  { sessionNumber: 3, sessionType: "Predavanja", daysAgo: 28 },
  { sessionNumber: 3, sessionType: "Auditorne vežbe", daysAgo: 27 },
  { sessionNumber: 4, sessionType: "Predavanja", daysAgo: 21 },
  { sessionNumber: 4, sessionType: "Računarske vežbe", daysAgo: 20 },
  { sessionNumber: 5, sessionType: "Predavanja", daysAgo: 14 },
  { sessionNumber: 5, sessionType: "Laboratorijske vežbe", daysAgo: 13 },
  { sessionNumber: 6, sessionType: "Predavanja", daysAgo: 7 },
  { sessionNumber: 6, sessionType: "Računarske vežbe", daysAgo: 6 },
];

export function buildMockAttendances(): Attendance[] {
  const now = Date.now();
  return SESSIONS.map((session, index) => ({
    id: index + 1,
    recordedAt: new Date(now - session.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
    student: STUDENT,
    session: {
      id: index + 1,
      sessionNumber: session.sessionNumber,
      sessionType: session.sessionType,
      assistant: ASSISTANT,
    },
  }));
}
