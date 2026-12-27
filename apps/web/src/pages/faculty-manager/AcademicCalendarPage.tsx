import { useMemo, useState } from "react";
import type { AcademicCalendarScope } from "@tapizlabs/sdk/academic-calendar";
import { ConfirmDialog, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import {
  AcademicCalendarActionModal,
  AcademicCalendarBoard,
  CalendarActions,
  CalendarLegendDialog,
  useAcademicReleaseCalendar,
  type AcademicCalendarBlackout,
  type AcademicCalendarPeriod,
  type CalendarEntry,
  type CalendarScope,
} from "../../features/academic-calendar";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { useToast } from "../../shared/hooks/useToast";
import { useApiError } from "../../shared/hooks/useApiError";
import { useFacultyScope } from "../../shared/faculty-switcher/useFacultyScope";

type CalendarLocale = "sr" | "sr-Cyrl" | "en" | "fr" | "hu";
function calendarLocale(language: string): CalendarLocale {
  if (language === "sr-Cyrl") return "sr-Cyrl";
  if (language.startsWith("en")) return "en";
  if (language.startsWith("fr")) return "fr";
  if (language.startsWith("hu")) return "hu";
  return "sr";
}

function defaultAcademicYear(): string {
  const now = new Date();
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
}

function academicYearRange(value: string): {
  startsAt: string;
  endsAt: string;
  academicYear: string;
} {
  const startYear = Number(value.slice(0, 4));
  if (!Number.isInteger(startYear))
    return { startsAt: "", endsAt: "", academicYear: value };
  return {
    startsAt: new Date(Date.UTC(startYear, 7, 1)).toISOString(),
    endsAt: new Date(Date.UTC(startYear + 1, 9, 1)).toISOString(),
    academicYear: value,
  };
}

export default function AcademicCalendarPage() {
  const { t, i18n } = useNamespace("common");
  const { user } = useAuth();
  const faculty = useFacultyScope();
  const { facultyId } = faculty;
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const canManage =
    user?.role === "faculty_manager" || user?.role === "super_admin";
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear);
  const [action, setAction] = useState<
    "period" | "blackout" | "release" | null
  >(null);
  const [editing, setEditing] = useState<
    AcademicCalendarPeriod | AcademicCalendarBlackout | null
  >(null);
  const [initialDate, setInitialDate] = useState("");
  const [initialCategoryKey, setInitialCategoryKey] = useState("teaching");
  const [actionError, setActionError] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [deleting, setDeleting] = useState<AcademicCalendarPeriod | AcademicCalendarBlackout | null>(null);
  const scope = useMemo<AcademicCalendarScope | null>(
    () => (facultyId ? { type: "faculty", id: facultyId } : null),
    [facultyId],
  );
  const range = useMemo(() => academicYearRange(academicYear), [academicYear]);
  const data = useAcademicReleaseCalendar(scope, range);
  const closeAction = () => {
    setAction(null);
    setEditing(null);
    setInitialDate("");
    setInitialCategoryKey("teaching");
    setActionError(null);
  };
  const openCreate = (date = "", categoryKey = "teaching") => {
    setEditing(null);
    setInitialDate(date);
    setInitialCategoryKey(categoryKey);
    setActionError(null);
    setAction("period");
  };
  const openRelease = () => {
    setEditing(null);
    setInitialDate("");
    setActionError(null);
    setAction("release");
  };
  const openEdit = (entry: CalendarEntry) => {
    if (!canManage) return;
    const item: AcademicCalendarPeriod | AcademicCalendarBlackout | undefined =
      entry.period ?? entry.blackout;
    if (!item) return;
    setEditing(item);
    setAction("academicYear" in item ? "period" : "blackout");
    setActionError(null);
  };
  const handleError = (error: unknown, fallback = t("academicCalendar.modal.error")) =>
    setActionError(resolveApiError(error, fallback));
  const handleMutationError = (error: unknown) => handleError(error);
  const onSuccess = (message = t("academicCalendar.modal.success")) => {
    closeAction();
    showToast(message, true);
  };
  const exportPdf = async () => {
    try {
      await data.exportPdf.mutateAsync({
        academicYear,
        locale: calendarLocale(i18n.language),
      });
    } catch {
      showToast(t("academicCalendar.export.error"), false);
    }
  };
  const printPdf = async () => {
    try {
      const blob = await data.printPdf.mutateAsync({
        academicYear,
        locale: calendarLocale(i18n.language),
      });
      const url = URL.createObjectURL(blob);
      const frame = document.createElement("iframe");
      frame.title = t("academicCalendar.export.print");
      frame.style.position = "fixed";
      frame.style.width = "1px";
      frame.style.height = "1px";
      frame.style.opacity = "0";
      frame.src = url;
      frame.onload = () => {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
          frame.remove();
        }, 60_000);
      };
      document.body.appendChild(frame);
    } catch {
      showToast(t("academicCalendar.export.error"), false);
    }
  };
  const importCsv = async (file: File) => {
    try {
      const csv = await file.text();
      await data.importCsv.mutateAsync({ academicYear, csv });
      showToast(t("academicCalendar.import.done"), true);
    } catch (error) {
      handleError(error, t("academicCalendar.import.error"));
    }
  };
  const confirmDelete = () => {
    if (!deleting) return;
    const remove = "academicYear" in deleting ? data.deletePeriod : data.deleteBlackout;
    remove.mutate(deleting.id, {
      onSuccess: () => showToast(t("academicCalendar.dialog.deleted"), true),
      onError: (error: unknown) => showToast(resolveApiError(error, t("academicCalendar.modal.error")), false),
      onSettled: () => setDeleting(null),
    });
  };
  const facultyName = faculty.facultyName ?? t("academicCalendar.faculty");
  const categories = data.calendar.data?.categories ?? [];

  return (
    <>
      <div className="min-w-0 space-y-4">
        <ScreenTitle title={t("academicCalendar.title")} subtitle={facultyName}>
          <CalendarActions
            academicYear={academicYear}
            canManage={canManage}
            onAcademicYearChange={setAcademicYear}
            onCreate={() => openCreate("", "teaching")}
            onDefineSemester={() => openCreate("", "semester")}
            onScheduleRelease={openRelease}
            onEditLegend={() => {
              setActionError(null);
              setLegendOpen(true);
            }}
            onImportCsv={importCsv}
            onExportCsv={() =>
              data.exportCsv
                .mutateAsync({ academicYear })
                .catch(() => showToast(t("academicCalendar.export.error"), false))
            }
            onExportPdf={exportPdf}
            onPrintPdf={printPdf}
            onCopyPreviousYear={() =>
              data.copyPreviousYear.mutate(
                { targetAcademicYear: academicYear },
                {
                  onSuccess: () => onSuccess(t("academicCalendar.template.success")),
                  onError: (error: unknown) =>
                    showToast(resolveApiError(error, t("academicCalendar.template.error")), false),
                },
              )
            }
          />
        </ScreenTitle>
        <AcademicCalendarBoard
          key={academicYear}
          data={data.calendar.data ?? null}
          releases={data.releases.data ?? []}
          academicYear={academicYear}
          isLoading={data.calendar.isLoading || data.releases.isLoading}
          canManage={canManage}
          onCreatePeriod={openCreate}
          onEditEntry={openEdit}
          onUnscheduleRelease={(item) =>
            data.unscheduleRelease.mutate(item.id, {
              onSuccess: () => onSuccess(),
              onError: (error: unknown) =>
                showToast(resolveApiError(error, t("academicCalendar.modal.error")), false),
            })
          }
        />
      </div>
      <AcademicCalendarActionModal
        key={`${action ?? "closed"}-${editing?.id ?? "new"}-${initialDate}-${initialCategoryKey}`}
        action={canManage ? action : null}
        editing={editing}
        scope={(scope ?? { type: "faculty", id: 0 }) as CalendarScope}
        onClose={closeAction}
        onDelete={() => {
          setDeleting(editing);
          closeAction();
        }}
        onCreatePeriod={(input) =>
          data.createPeriod.mutate(input, {
            onSuccess: () => onSuccess(),
            onError: handleMutationError,
          })
        }
        onUpdatePeriod={(id, input) =>
          data.updatePeriod.mutate(
            { id, input },
            { onSuccess: () => onSuccess(), onError: handleMutationError },
          )
        }
        onCreateBlackout={(input) =>
          data.createBlackout.mutate(input, {
            onSuccess: () => onSuccess(),
            onError: handleMutationError,
          })
        }
        onUpdateBlackout={(id, input) =>
          data.updateBlackout.mutate(
            { id, input },
            { onSuccess: () => onSuccess(), onError: handleMutationError },
          )
        }
        onScheduleRelease={(input) =>
          data.scheduleRelease.mutate(input, {
            onSuccess: () => onSuccess(),
            onError: handleMutationError,
          })
        }
        isPending={
          data.createPeriod.isPending ||
          data.updatePeriod.isPending ||
          data.createBlackout.isPending ||
          data.updateBlackout.isPending ||
          data.scheduleRelease.isPending
        }
        error={actionError}
        initialDate={initialDate}
        academicYear={academicYear}
        categories={categories}
        initialCategoryKey={initialCategoryKey}
      />
      {deleting && (
        <ConfirmDialog
          danger
          icon={<Trash size={16} />}
          title={t("academicCalendar.dialog.deleteTitle", { name: deleting.name })}
          description={t("academicCalendar.dialog.deleteDescription")}
          confirmLabel={t("common.delete")}
          loading={data.deletePeriod.isPending || data.deleteBlackout.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
      <CalendarLegendDialog
        open={legendOpen}
        categories={categories}
        saving={data.saveCategory.isPending || data.updateCategory.isPending}
        error={actionError}
        onClose={() => {
          setLegendOpen(false);
          setActionError(null);
        }}
        onSave={(input, isNew) =>
          (isNew ? data.saveCategory : data.updateCategory)
            .mutateAsync(input)
            .then(() => showToast(t("academicCalendar.legendManagement.success"), true))
            .catch((error: unknown) => {
              handleError(error);
              throw error;
            })
        }
        onDelete={(key) => data.deleteCategory.mutate(key, { onError: handleMutationError })}
      />
    </>
  );
}
