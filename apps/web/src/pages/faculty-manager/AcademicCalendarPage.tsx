import { useMemo, useState } from "react";
import {
  Button,
  CalendarMonth,
  Clock,
  ColorSwatchPicker,
  Edit,
  FormError,
  InfoBanner,
  Input,
  Palette,
  Plus,
  SidePanel,
  Trash,
  X,
} from "@tapizlabs/ui";
import type { AcademicCalendarScope } from "@tapizlabs/sdk/academic-calendar";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import {
  AcademicCalendarActionModal,
  AcademicCalendarBoard,
  useAcademicReleaseCalendar,
  type AcademicCalendarBlackout,
  type AcademicCalendarCopy,
  type AcademicCalendarPeriod,
  type CalendarScope,
} from "../../features/academic-calendar";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { useToast } from "../../shared/hooks/useToast";
import { useApiError } from "../../shared/hooks/useApiError";

const LEGEND_COLOR_OPTIONS = [
  ["#2F6FBA", "blue"],
  ["#2CA58D", "green"],
  ["#D64550", "red"],
  ["#E5A93D", "yellow"],
  ["#168AAD", "turquoise"],
  ["#6C5CE7", "purple"],
  ["#F97316", "orange"],
  ["#EC4899", "pink"],
  ["#C026D3", "magenta"],
  ["#4F46E5", "indigo"],
  ["#06B6D4", "cyan"],
  ["#84CC16", "lime"],
  ["#65A30D", "olive"],
  ["#A16207", "brown"],
  ["#64748B", "gray"],
  ["#1E3A8A", "navy"],
] as const;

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
  const [legendColor, setLegendColor] = useState("#2F6FBA");
  const [legendName, setLegendName] = useState("");
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(
    null,
  );
  const scope = useMemo<AcademicCalendarScope | null>(
    () => (user?.facultyId ? { type: "faculty", id: user.facultyId } : null),
    [user],
  );
  const range = useMemo(() => academicYearRange(academicYear), [academicYear]);
  const data = useAcademicReleaseCalendar(scope, range);
  const copy: AcademicCalendarCopy = {
    title: t("academicCalendar.title"),
    subtitle: t("academicCalendar.subtitle"),
    scopeLabel: t("academicCalendar.scope"),
    scopeValue: scope ? `faculty:${scope.id}` : "",
    scopeOptions: [],
    rangeStartLabel: t("academicCalendar.rangeStart"),
    rangeEndLabel: t("academicCalendar.rangeEnd"),
    periodsTitle: t("academicCalendar.periods"),
    periodsEmpty: t("academicCalendar.periodsEmpty"),
    periodsAction: t("academicCalendar.periodAction"),
    blackoutsTitle: t("academicCalendar.blackouts"),
    blackoutsEmpty: t("academicCalendar.blackoutsEmpty"),
    blackoutsAction: t("academicCalendar.blackoutAction"),
    releasesTitle: t("academicCalendar.releases"),
    releasesEmpty: t("academicCalendar.releasesEmpty"),
    releaseTypeLabel: (value) => t(`academicCalendar.contentTypes.${value}`),
    removeLabel: t("common.remove"),
    scheduleLabel: t("academicCalendar.releaseAction"),
    addEntryLabel: t("academicCalendar.addEntry"),
    editLabel: t("common.edit"),
    readOnlyLabel: t("academicCalendar.readOnly"),
    academicYearLabel: t("academicCalendar.academicYearLabel"),
    academicYearPlaceholder: t("academicCalendar.academicYearPlaceholder"),
    overviewLabel: t("academicCalendar.overview"),
    facultyCalendarLabel: t("academicCalendar.scope"),
    previousYearLabel: t("academicCalendar.template.previousYear"),
    nextYearLabel: t("academicCalendar.template.targetYear"),
    actionsLabel: t("common.actions", { defaultValue: "Radnje" }),
    importCsvLabel: t("academicCalendar.import.title"),
    exportCsvLabel: t("academicCalendar.export.csv"),
    exportPdfLabel: t("academicCalendar.export.pdf"),
    printPdfLabel: t("academicCalendar.export.print"),
    copyPreviousLabel: t("academicCalendar.template.copyPreviousYear"),
    editLegendLabel: t("academicCalendar.legendManagement.title"),
    winterSemesterLabel: t("academicCalendar.semesters.winter"),
    summerSemesterLabel: t("academicCalendar.semesters.summer"),
    overviewViewLabel: t("academicCalendar.views.overview"),
    examViewLabel: t("academicCalendar.views.exams"),
    defineSemesterLabel: t("academicCalendar.defineSemester"),
    weekdays: [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ].map((day) => t(`academicCalendar.weekdaysShort.${day}`)),
    summary: {
      semesters: t("academicCalendar.summary.semesters"),
      teaching: t("academicCalendar.summary.teaching"),
      nonWorking: t("academicCalendar.summary.nonWorking"),
      makeUp: t("academicCalendar.summary.makeUp"),
      exams: t("academicCalendar.summary.exams"),
      important: t("academicCalendar.summary.important"),
    },
    legendTitle: t("academicCalendar.legend"),
    kindLabel: (value) => t(`academicCalendar.modal.kinds.${value}`),
    monthLabel: (month) => t(`academicCalendar.months.${month}`),
    emptyDescription: canManage
      ? t("academicCalendar.emptyManager")
      : t("academicCalendar.emptyReadOnly"),
    modal: {
      periodTitle: t("academicCalendar.periodAction"),
      blackoutTitle: t("academicCalendar.blackoutAction"),
      releaseTitle: t("academicCalendar.releaseAction"),
      name: t("academicCalendar.modal.name"),
      academicYear: t("academicCalendar.modal.academicYear"),
      kind: t("academicCalendar.modal.kind"),
      semesterStartsAt: t("academicCalendar.modal.semesterStartsAt"),
      semesterEndsAt: t("academicCalendar.modal.semesterEndsAt"),
      startsAt: t("academicCalendar.rangeStart"),
      endsAt: t("academicCalendar.rangeEnd"),
      reason: t("academicCalendar.modal.reason"),
      contentType: t("academicCalendar.modal.contentType"),
      contentId: t("academicCalendar.modal.contentId"),
      subjectId: t("academicCalendar.modal.subjectId"),
      releaseAt: t("academicCalendar.modal.releaseAt"),
      submit: t("common.saveChanges"),
      cancel: t("common.cancel"),
      success: t("academicCalendar.modal.success"),
      error: t("academicCalendar.modal.error"),
      kindOptions: {
        semester: t("academicCalendar.modal.kinds.semester"),
        teaching: t("academicCalendar.modal.kinds.teaching"),
        non_working: t("academicCalendar.modal.kinds.non_working"),
        make_up: t("academicCalendar.modal.kinds.make_up"),
        exam: t("academicCalendar.modal.kinds.exam"),
        important: t("academicCalendar.modal.kinds.important"),
        term: t("academicCalendar.modal.kinds.term"),
        enrollment: t("academicCalendar.modal.kinds.enrollment"),
        holiday: t("academicCalendar.modal.kinds.holiday"),
        custom: t("academicCalendar.modal.kinds.custom"),
      },
      contentTypes: {
        material: t("academicCalendar.contentTypes.material"),
        post: t("academicCalendar.contentTypes.post"),
        form: t("academicCalendar.contentTypes.form"),
        quiz: t("academicCalendar.contentTypes.quiz"),
        practical: t("academicCalendar.contentTypes.practical"),
        document: t("academicCalendar.contentTypes.document"),
        deck: t("academicCalendar.contentTypes.deck"),
      },
    },
  };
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
  const openEdit = (
    item: AcademicCalendarPeriod | AcademicCalendarBlackout,
  ) => {
    setEditing(item);
    setAction("academicYear" in item ? "period" : "blackout");
    setActionError(null);
  };
  const handleError = (error: unknown, fallback = copy.modal.error) =>
    setActionError(resolveApiError(error, fallback));
  const handleMutationError = (error: unknown) => handleError(error);
  const onSuccess = (message = copy.modal.success) => {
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
      frame.title = copy.printPdfLabel;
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
      showToast(t("academicCalendar.import.success", { count: "" }), true);
    } catch (error) {
      handleError(error, t("academicCalendar.import.error"));
    }
  };
  const facultyName = user?.facultyName ?? t("academicCalendar.faculty");

  const categories = data.calendar.data?.categories ?? [];
  const legendColors = LEGEND_COLOR_OPTIONS.map(([value, name]) => ({
    value,
    color: value,
    label: t(`academicCalendar.colors.${name}`),
  }));
  const selectedColor =
    legendColors.find((option) => option.value === legendColor)?.color ??
    "#2F6FBA";
  const saveLegendCategory = () => {
    const label = legendName.trim();
    if (!label) return;
    const key =
      editingCategoryKey ??
      `custom_${label
        .toLocaleLowerCase("sr-Latn")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 48)}`;
    const input = {
      key,
      label,
      color: selectedColor.startsWith("#") ? selectedColor : "#64748B",
      sortOrder:
        categories.find((category) => category.key === key)?.sortOrder ??
        100 + categories.length,
    };
    const mutation = editingCategoryKey
      ? data.updateCategory
      : data.saveCategory;
    mutation.mutate(input, {
      onSuccess: () => {
        setLegendName("");
        setEditingCategoryKey(null);
        showToast(t("academicCalendar.legendManagement.success"), true);
      },
      onError: handleMutationError,
    });
  };
  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<CalendarMonth size={18} />}
          title={copy.title}
          subtitle={t(
            canManage
              ? "academicCalendar.facultyWorkCalendarDescription"
              : "academicCalendar.viewerDescription",
          )}
          action={
            canManage ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  icon={<Clock size={14} />}
                  onClick={openRelease}
                >
                  {copy.scheduleLabel}
                </Button>
                <Button
                  variant="secondary"
                  icon={<CalendarMonth size={14} />}
                  onClick={() => openCreate("", "semester")}
                >
                  {copy.defineSemesterLabel}
                </Button>
                <Button
                  variant="primary"
                  icon={<Plus size={14} />}
                  onClick={() => openCreate("", "teaching")}
                >
                  {copy.addEntryLabel}
                </Button>
              </div>
            ) : undefined
          }
          aside={
            !canManage ? <InfoBanner text={copy.readOnlyLabel} /> : undefined
          }
        />
        <AcademicCalendarBoard
          data={data.calendar.data ?? null}
          releases={data.releases.data ?? []}
          copy={copy}
          academicYear={academicYear}
          facultyName={facultyName}
          isLoading={data.calendar.isLoading || data.releases.isLoading}
          canManage={canManage}
          onAcademicYearChange={setAcademicYear}
          onCreatePeriod={openCreate}
          onEditLegend={() => setLegendOpen(true)}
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
                onSuccess: () =>
                  onSuccess(t("academicCalendar.template.success")),
                onError: (error: unknown) =>
                  handleError(error, t("academicCalendar.template.error")),
              },
            )
          }
          onEditPeriod={openEdit}
          onEditBlackout={openEdit}
          onUnscheduleRelease={(item) =>
            data.unscheduleRelease.mutate(item.id, {
              onSuccess: () => onSuccess(),
              onError: handleMutationError,
            })
          }
        />
      </div>
      <AcademicCalendarActionModal
        key={`${action ?? "closed"}-${editing?.id ?? "new"}-${initialDate}-${initialCategoryKey}`}
        action={canManage ? action : null}
        editing={editing}
        scope={(scope ?? { type: "faculty", id: 0 }) as CalendarScope}
        copy={copy.modal}
        common={{
          editLabel: copy.editLabel,
          addEntryLabel: copy.addEntryLabel,
        }}
        onClose={closeAction}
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
      <SidePanel
        isOpen={legendOpen}
        onClose={() => setLegendOpen(false)}
        title={t("academicCalendar.legendManagement.title")}
        subtitle={t("academicCalendar.legendManagement.description")}
        icon={<Palette size={18} />}
        closeLabel={t("common.cancel")}
        footer={
          <div className="flex gap-2">
            <Button
              fullWidth
              variant="primary"
              icon={
                editingCategoryKey ? <Palette size={14} /> : <Plus size={14} />
              }
              disabled={!legendName.trim()}
              loading={
                data.saveCategory.isPending || data.updateCategory.isPending
              }
              onClick={saveLegendCategory}
            >
              {t(
                editingCategoryKey
                  ? "academicCalendar.legendManagement.save"
                  : "academicCalendar.legendManagement.addCategory",
              )}
            </Button>
            <Button
              fullWidth
              variant="secondary"
              icon={<X size={14} />}
              onClick={() => {
                setEditingCategoryKey(null);
                setLegendName("");
                setLegendOpen(false);
              }}
            >
              {t("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-txt-3">
            {t("academicCalendar.categories.description")}
          </p>
          <label className="block text-xs font-semibold text-txt-3">
            {t("academicCalendar.legendManagement.categoryName")}
            <Input
              className="mt-1.5"
              value={legendName}
              onChange={(event) => setLegendName(event.target.value)}
              maxLength={80}
            />
          </label>
          <p className="text-xs font-semibold text-txt-3">
            {t("academicCalendar.legendManagement.categoryColor")}
          </p>
          <ColorSwatchPicker
            options={legendColors}
            value={legendColor}
            onChange={setLegendColor}
          />
          <div className="space-y-2">
            {categories.map((category) => (
              <div
                key={category.key}
                className="flex items-center justify-between gap-3 border-b border-border/45 py-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-txt-2">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="truncate">{category.label}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="secondary"
                    icon={<Edit size={13} />}
                    onClick={() => {
                      setEditingCategoryKey(category.key);
                      setLegendName(category.label);
                      setLegendColor(
                        legendColors.some(
                          (option) => option.value === category.color,
                        )
                          ? category.color
                          : legendColors[0].value,
                      );
                    }}
                  >
                    {t("academicCalendar.legendManagement.editCategory")}
                  </Button>
                  {category.isCustom ? (
                    <Button
                      size="xs"
                      variant="outline-danger"
                      icon={<Trash size={13} />}
                      onClick={() =>
                        data.deleteCategory.mutate(category.key, {
                          onError: handleMutationError,
                        })
                      }
                    >
                      {t("academicCalendar.legendManagement.deleteCategory")}
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <FormError message={actionError} />
        </div>
      </SidePanel>
    </>
  );
}
