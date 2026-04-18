import { SubjectReport } from "./SubjectReport";

export interface ReportResponse {
  period: "weekly" | "monthly";
  reports: SubjectReport[];
}
