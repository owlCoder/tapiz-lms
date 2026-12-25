export interface TranscriptExamStatus {
  registered: number;
  passed: number;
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
