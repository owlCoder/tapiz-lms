export interface SendAlertBody {
  to: string;
  appName?: string;
  /** e.g. "New issue", "Regression", "Spike" */
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
}
