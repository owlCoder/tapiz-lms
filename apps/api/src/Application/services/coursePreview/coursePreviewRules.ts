import type {
  CoursePreviewItemStatus,
  CoursePreviewReason,
} from "../../../Domain/dto/coursePreview/CoursePreviewDto";
import { isWithinWindow } from "../knowledge/QuizAvailabilityService";
import { hasVisibilityStarted, isVisibleNow } from "../../../shared/visibility";

export interface PreviewState {
  status: CoursePreviewItemStatus;
  reason: CoursePreviewReason;
}

export function publicationState(
  isPublished: boolean,
  publishAt: Date | null,
  expiresAt: Date | null,
  at: Date,
): PreviewState {
  if (!isPublished) return { status: "hidden", reason: "draft" };
  if (publishAt && at < publishAt) return { status: "scheduled", reason: "opens_later" };
  if (expiresAt && at >= expiresAt) return { status: "expired", reason: "window_closed" };
  return isVisibleNow(publishAt, expiresAt, at)
    ? { status: "visible", reason: "published" }
    : { status: "hidden", reason: "draft" };
}

export function quizWindowState(opensAt: Date | null, closesAt: Date | null, at: Date): PreviewState {
  if (opensAt && at < opensAt) return { status: "scheduled", reason: "opens_later" };
  if (closesAt && at > closesAt) return { status: "expired", reason: "window_closed" };
  return isWithinWindow(opensAt, closesAt, at)
    ? { status: "visible", reason: "window_active" }
    : { status: "hidden", reason: "window_closed" };
}

export function activityState(
  visibleFrom: Date | null,
  uploadsOpenAt: Date | null,
  uploadsCloseAt: Date | null,
  at: Date,
): PreviewState {
  if (!hasVisibilityStarted(visibleFrom, at)) return { status: "scheduled", reason: "opens_later" };
  if (uploadsOpenAt && at < uploadsOpenAt) return { status: "locked", reason: "upload_not_open" };
  if (uploadsCloseAt && at > uploadsCloseAt) return { status: "locked", reason: "upload_closed" };
  return { status: "visible", reason: "window_active" };
}
