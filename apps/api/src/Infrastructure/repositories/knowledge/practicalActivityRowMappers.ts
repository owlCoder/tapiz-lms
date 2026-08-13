import { PracticalActivity } from "../../../Domain/models/attendance/PracticalActivity";
import { ActivityAttachment } from "../../../Domain/models/attendance/ActivityAttachment";
import { ActivitySubmission } from "../../../Domain/models/attendance/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/attendance/SubmissionFile";
import { practicalActivities, activityAttachments, activitySubmissions, submissionFiles } from "../../db/schema";

export function rowToActivity(row: typeof practicalActivities.$inferSelect): PracticalActivity {
  const a = Object.assign(new PracticalActivity(), row);
  a.allowedMimeTypes = (row.allowedMimeTypes as string[]) ?? [];
  return a;
}

export function rowToAttachment(row: typeof activityAttachments.$inferSelect): ActivityAttachment {
  return Object.assign(new ActivityAttachment(), row);
}

export function rowToSubmission(row: typeof activitySubmissions.$inferSelect): ActivitySubmission {
  return Object.assign(new ActivitySubmission(), row);
}

export function rowToFile(row: typeof submissionFiles.$inferSelect): SubmissionFile {
  return Object.assign(new SubmissionFile(), row);
}
