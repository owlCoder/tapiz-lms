import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { academicCalendarService } from "@tapizlabs/sdk/academic-calendar";
import { releaseCalendarService } from "@tapizlabs/sdk/release-calendar";
import type { AcademicCalendarScope } from "@tapizlabs/sdk/academic-calendar";

function toOffsetDate(
  value: string | undefined,
  endOfDay = false,
): string | undefined {
  if (!value) return undefined;
  if (value.includes("T")) return value;
  return new Date(
    `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`,
  ).toISOString();
}

export function useAcademicReleaseCalendar(
  scope: AcademicCalendarScope | null,
  range: { startsAt?: string; endsAt?: string; academicYear?: string },
) {
  const queryClient = useQueryClient();
  const calendarKey = ["academic-calendar", scope, range] as const;
  const releaseKey = ["release-calendar", scope, range] as const;
  const calendar = useQuery({
    queryKey: calendarKey,
    queryFn: () =>
      academicCalendarService
        .list(scope!, {
          startsAt: toOffsetDate(range.startsAt),
          endsAt: toOffsetDate(range.endsAt, true),
          academicYear: range.academicYear,
        })
        .then((response) => response.data),
    enabled: scope !== null,
  });
  const releases = useQuery({
    queryKey: releaseKey,
    queryFn: () =>
      releaseCalendarService
        .list({
          startsAt: toOffsetDate(range.startsAt)!,
          endsAt: toOffsetDate(range.endsAt, true)!,
        })
        .then((response) => response.data),
    enabled: scope !== null && Boolean(range.startsAt && range.endsAt),
  });
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["academic-calendar"] });
    void queryClient.invalidateQueries({ queryKey: ["release-calendar"] });
  };
  const createPeriod = useMutation({
    mutationFn: academicCalendarService.createPeriod,
    onSuccess: invalidate,
  });
  const updatePeriod = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Parameters<typeof academicCalendarService.updatePeriod>[1];
    }) => academicCalendarService.updatePeriod(id, input),
    onSuccess: invalidate,
  });
  const deletePeriod = useMutation({
    mutationFn: academicCalendarService.deletePeriod,
    onSuccess: invalidate,
  });
  const createBlackout = useMutation({
    mutationFn: academicCalendarService.createBlackout,
    onSuccess: invalidate,
  });
  const updateBlackout = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Parameters<typeof academicCalendarService.updateBlackout>[1];
    }) => academicCalendarService.updateBlackout(id, input),
    onSuccess: invalidate,
  });
  const deleteBlackout = useMutation({
    mutationFn: academicCalendarService.deleteBlackout,
    onSuccess: invalidate,
  });
  const scheduleRelease = useMutation({
    mutationFn: releaseCalendarService.schedule,
    onSuccess: invalidate,
  });
  const unscheduleRelease = useMutation({
    mutationFn: releaseCalendarService.unschedule,
    onSuccess: invalidate,
  });
  const importCsv = useMutation({
    mutationFn: ({
      academicYear,
      csv,
    }: {
      academicYear: string;
      csv: string;
    }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.importCsv({
        facultyId: scope.id,
        academicYear,
        csv,
      });
    },
    onSuccess: invalidate,
  });
  const copyPreviousYear = useMutation({
    mutationFn: ({ targetAcademicYear }: { targetAcademicYear: string }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      const targetStart = Number(targetAcademicYear.slice(0, 4));
      return academicCalendarService.copyTemplate({
        facultyId: scope.id,
        sourceAcademicYear: `${targetStart - 1}/${targetStart}`,
        targetAcademicYear,
      });
    },
    onSuccess: invalidate,
  });
  const exportCsv = useMutation({
    mutationFn: ({ academicYear }: { academicYear: string }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.exportCsv(scope.id, academicYear);
    },
  });
  const exportPdf = useMutation({
    mutationFn: ({
      academicYear,
      locale,
    }: {
      academicYear: string;
      locale: "sr" | "sr-Cyrl" | "en" | "fr" | "hu";
    }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.exportPdf(scope.id, academicYear, locale);
    },
  });
  const printPdf = useMutation({
    mutationFn: ({
      academicYear,
      locale,
    }: {
      academicYear: string;
      locale: "sr" | "sr-Cyrl" | "en" | "fr" | "hu";
    }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.fetchPdf(scope.id, academicYear, locale);
    },
  });
  const saveCategory = useMutation({
    mutationFn: ({
      key,
      label,
      color,
      sortOrder,
    }: {
      key: string;
      label: string;
      color: string;
      sortOrder: number;
    }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.createCategory({
        facultyId: scope.id,
        key,
        label,
        color,
        sortOrder,
      });
    },
    onSuccess: invalidate,
  });
  const updateCategory = useMutation({
    mutationFn: ({
      key,
      label,
      color,
      sortOrder,
    }: {
      key: string;
      label: string;
      color: string;
      sortOrder: number;
    }) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.updateCategory(key, scope.id, {
        label,
        color,
        sortOrder,
      });
    },
    onSuccess: invalidate,
  });
  const deleteCategory = useMutation({
    mutationFn: (key: string) => {
      if (scope?.type !== "faculty")
        throw new Error("Faculty calendar is unavailable");
      return academicCalendarService.deleteCategory(key, scope.id);
    },
    onSuccess: invalidate,
  });

  return {
    calendar,
    releases,
    createPeriod,
    updatePeriod,
    deletePeriod,
    createBlackout,
    updateBlackout,
    deleteBlackout,
    scheduleRelease,
    unscheduleRelease,
    importCsv,
    copyPreviousYear,
    exportCsv,
    exportPdf,
    printPdf,
    saveCategory,
    updateCategory,
    deleteCategory,
  };
}
