import { useQueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { ApiSuccessBody } from "@tapizlabs/sdk/contracts";
import { qk } from "../../../shared/queryKeys";
import { attendanceService } from "@tapizlabs/sdk/attendance";

interface UseAttendancePageActionsParams {
  subjectId: number | null;
  t: TFunction<"attendance", undefined>;
  showToast: (message: string, success: boolean) => void;
  resolveApiSuccess: (body: ApiSuccessBody | undefined, fallback?: string) => string;
}

export function useAttendancePageActions({ subjectId, t, showToast, resolveApiSuccess }: UseAttendancePageActionsParams) {
  const queryClient = useQueryClient();

  const invalidateAttendances = () => {
    if (!subjectId) return;
    queryClient.invalidateQueries({ queryKey: ["attendances", subjectId] });
    queryClient.invalidateQueries({ queryKey: qk.attendanceStats(subjectId) });
    queryClient.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId) });
  };

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    if (!subjectId) return;
    try {
      await attendanceService.manualAdd(subjectId, studentId, sessionId);
      invalidateAttendances();
      showToast(t("toasts.added"), true);
    } catch (error: unknown) {
      const axiosError = error as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosError.response?.data?.message ?? t("toasts.addError"), false);
    }
  };

  const handleManualAddBulk = async (studentIds: number[], sessionId: number) => {
    if (!subjectId) return;
    try {
      const response = await attendanceService.manualAddBulk(subjectId, studentIds, sessionId);
      invalidateAttendances();
      showToast(resolveApiSuccess(response.data, t("toasts.added")), true);
    } catch (error: unknown) {
      const axiosError = error as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosError.response?.data?.message ?? t("toasts.bulkAddError"), false);
    }
  };

  const handleDeleteById = async (attendanceId: number) => {
    if (!subjectId) return;
    try {
      await attendanceService.manualDelete(attendanceId, subjectId);
      invalidateAttendances();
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
