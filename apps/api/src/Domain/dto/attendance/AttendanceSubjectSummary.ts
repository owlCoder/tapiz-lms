export interface AttendanceSubjectSummary {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  attendedCurrentYear: number;
  totalSessionsCurrentYear: number;
  attendedAllTime: number;
  totalSessionsAllTime: number;
}
