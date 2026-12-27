/** Exam terms the student registered for: the ones already held and the ones still ahead. */
interface TranscriptExamStatus {
  past: number;
  upcoming: number;
}

export interface TranscriptSubjectRow {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  sheetCount: number;
  attendedAllTime: number;
  totalSessionsAllTime: number;
  exams: TranscriptExamStatus;
}

export interface TranscriptSummary {
  subjectsCount: number;
  sheetsCount: number;
  overallAttendedAllTime: number;
  overallTotalSessionsAllTime: number;
}
