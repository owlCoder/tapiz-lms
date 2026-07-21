export interface AttendanceStudent {
  id: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
}

export interface AllRow {
  kind: "prisutan" | "odsutan";
  key: number;
  student: AttendanceStudent;
  time: string | null;
}

/** A group of sessions sharing the same (sessionNumber, sessionType) - one per assistant who ran it. */
export interface SessionGroup<TSession extends { sessionNumber: number; sessionType: string }> {
  key: string;
  sessionNumber: number;
  sessionType: TSession["sessionType"];
  sessions: TSession[];
}

export function groupSessionsByNumberAndType<TSession extends { sessionNumber: number; sessionType: string }>(
  sessions: TSession[],
): SessionGroup<TSession>[] {
  const groups = new Map<string, SessionGroup<TSession>>();
  for (const session of sessions) {
    const key = `${session.sessionNumber}::${session.sessionType}`;
    const existing = groups.get(key);
    if (existing) existing.sessions.push(session);
    else groups.set(key, { key, sessionNumber: session.sessionNumber, sessionType: session.sessionType, sessions: [session] });
  }
  return [...groups.values()];
}
