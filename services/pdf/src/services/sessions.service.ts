import type { SessionsBody } from "../schemas/sessions.schema";

export interface SessionStats {
  total:       number;
  typeCounts:  Record<string, number>;
  typeEntries: [string, number][];
}

export function computeSessionStats(
  sessions: SessionsBody["sessions"],
): SessionStats {
  const total = sessions.length;

  const typeCounts = sessions.reduce<Record<string, number>>((acc, s) => {
    acc[s.sessionType] = (acc[s.sessionType] ?? 0) + 1;
    return acc;
  }, {});

  const typeEntries = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);

  return { total, typeCounts, typeEntries };
}
