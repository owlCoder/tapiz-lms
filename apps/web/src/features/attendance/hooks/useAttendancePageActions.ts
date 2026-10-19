import { useQueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { ApiSuccessBody } from "@tapizlabs/sdk/contracts";
import { qk } from "../../../shared/queryKeys";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { useApiError } from "../../../shared/hooks/useApiError";
import type { Attendance } from "../../../shared/models/Attendance";

interface UseAttendancePageActionsParams {
  subjectId: number | null;
  t: TFunction<"attendance", undefined>;
  showToast: (message: string, success: boolean) => void;
  resolveApiSuccess: (body: ApiSuccessBody | undefined, fallback?: string) => string;
}

export function useAttendancePageActions({ subjectId, t, showToast, resolveApiSuccess }: UseAttendancePageActionsParams) {
  const queryClient = useQueryClient();
  const { resolveApiError } = useApiError();

  const invalidateAttendances = async (sessionId?: number) => {
    if (!subjectId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["attendances", subjectId] }),
      queryClient.invalidateQueries({ queryKey: sessionId ? qk.attendanceBySession(sessionId) : ["attendances", "session"] }),
      queryClient.invalidateQueries({ queryKey: sessionId ? qk.attendanceSessionRoster(sessionId) : ["attendance-roster"] }),
    ]);
  };

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    if (!subjectId) return;
    try {
      const response = await attendanceService.manualAdd(subjectId, studentId, sessionId);
      await queryClient.cancelQueries({ queryKey: qk.attendanceBySession(sessionId) });
      queryClient.setQueryData<Attendance[]>(qk.attendanceBySession(sessionId), previous => [
        ...(previous ?? []).filter(row => row.student.id !== studentId), response.data,
      ]);
      await invalidateAttendances(sessionId);
      showToast(t("toasts.added"), true);
    } catch (error: unknown) {
      await invalidateAttendances(sessionId);
      showToast(resolveApiError(error, t("toasts.addError")), false);
    }
  };

  const handleManualAddBulk = async (studentIds: number[], sessionId: number) => {
    if (!subjectId) return;
    try {
      const response = await attendanceService.manualAddBulk(subjectId, studentIds, sessionId);
      await invalidateAttendances(sessionId);
      showToast(resolveApiSuccess(response.data, t("toasts.added")), true);
    } catch (error: unknown) {
      await invalidateAttendances(sessionId);
      showToast(resolveApiError(error, t("toasts.bulkAddError")), false);
    }
  };

  const handleDeleteById = async (attendanceId: number, sessionId?: number) => {
    if (!subjectId) return;
    try {
      await attendanceService.manualDelete(attendanceId, subjectId);
      await invalidateAttendances(sessionId);
      showToast(t("toasts.deleted"), true);
    } catch {
      showToast(t("toasts.deleteError"), false);
    }
  };

  return {
    handleManualAdd,
    handleManualAddBulk,
    handleDeleteById,
  };
}
