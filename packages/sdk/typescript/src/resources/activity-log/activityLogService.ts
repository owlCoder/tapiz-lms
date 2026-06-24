import type { AxiosResponse } from "axios";
import { activityLogApi } from "../../client/generatedApi";
import type { PageResult } from "../../shared/types/pagination";

export type ActivityEntity = "post" | "material" | "quiz" | "form" | "session" | "scoresheet" | "practical";
export type ActivityAction  = "created" | "updated" | "deleted" | "published" | "unpublished" | "locked" | "graded" | "submitted";

export interface ActivityLogDto {
  id: number;
  assistantId: number | null;
  facultyId:   number | null;
  subjectId:   number | null;
  entity:      ActivityEntity;
  action:      ActivityAction;
  entityId:    number | null;
  entityTitle: string;
  createdAt:   string;
}

/**
 * Delegates to the generated `ActivityLogApi` client (`client/generatedApi.ts`) — RouteContract
 * Phase 6, see `apps/api/MIGRATIONPLAN.md`. Public method names/signatures are unchanged so
 * existing `apps/web` consumers (`useMyActivity`, `useFacultyActivity`) need no changes; raw
 * `AxiosResponse` is preserved (matching the `notificationService.ts`/`todoService.ts` idiom)
 * since those hooks unwrap `.data` themselves. `getBySubject`/`useSubjectActivity` were removed
 * as dead code during this migration: the backend never implemented a `subject/:id` route (only
 * mentioned in a commit message, never built) and the web hook had zero call sites.
 */
export const activityLogService = {
  getMy: (days = 7, page = 1, limit = 5) =>
    activityLogApi.activityLogMy(days, page, limit) as unknown as Promise<AxiosResponse<PageResult<ActivityLogDto>>>,

  getFaculty: (days = 7, page = 1, limit = 5) =>
    activityLogApi.activityLogFaculty(days, page, limit) as unknown as Promise<AxiosResponse<PageResult<ActivityLogDto>>>,
};
