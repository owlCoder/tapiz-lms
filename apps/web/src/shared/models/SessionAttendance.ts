export interface SessionAttendance {
  sessionNumber: number;
  count: number;
  pct: number;
  createdAt: string;
  sessionType?: string;
}
