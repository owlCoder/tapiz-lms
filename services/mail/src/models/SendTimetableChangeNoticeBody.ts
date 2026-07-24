export type TimetableChangeNoticeKind = "approved" | "rejected";

export interface SendTimetableChangeNoticeBody {
  to: string;
  kind: TimetableChangeNoticeKind;
  subjectName: string;
  changeType: string;
  decisionNote?: string;
  appName?: string;
}
