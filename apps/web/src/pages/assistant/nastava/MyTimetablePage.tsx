import { useNamespace } from "../../../i18n/useNamespace";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Select, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { authService } from "../../../features/auth";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type { TimetableEntryWithNamesDto } from "@tapizlabs/sdk/timetable";
import { ChangeRequestForm, WeeklyTimetableGrid, useMyTimetable, useMyTimetableForYear } from "../../../features/timetable";
import { useToast } from "../../../shared/hooks/useToast";
import { adminInputClass as iS, Field } from "../../../features/admin";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../../utils/academicYear";

type TimetableFilter = {
  studyProgramId: string;
  semester: string;
  academicYear: string;
};

const defaultTimetableFilter = (): TimetableFilter => ({
  studyProgramId: "",
  semester: "1",
  academicYear: getCurrentAcademicYear(),
});

const ACADEMIC_YEAR_OPTIONS = getAcademicYearOptions(2, 2);

export default function MyTimetablePage() {
  // Lazy-loaded namespace: a bare `useTranslation` renders raw keys ("myTimetable.title").
  const { t } = useNamespace("timetable");
  const { user } = useAuth();
  const { showToast } = useToast();
  const facultyId = user?.facultyId ?? 0;

  const { data: studyPrograms = [] } = useQuery({
    queryKey: ["auth", "studyPrograms", facultyId],
    queryFn: () => authService.getStudyProgramsByFaculty(facultyId).then((r) => r.data),
    enabled: facultyId > 0,
  });

  // Zero-click default: current academic year, across every program/semester the assistant
  // teaches in. Manual filters below are an override (e.g. to look up a past semester), not a
  // gate — most visits need no interaction at all.
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<TimetableFilter | null>(null);
  const [filterDraft, setFilterDraft] = useState<TimetableFilter>(defaultTimetableFilter);
  const [changeRequestTarget, setChangeRequestTarget] = useState<TimetableEntryWithNamesDto | null>(null);

  const usingManualFilter = appliedFilter !== null;
  const currentYearQuery = useMyTimetableForYear(usingManualFilter ? "" : getCurrentAcademicYear());
  const manualQuery = useMyTimetable(
    usingManualFilter ? Number(appliedFilter.studyProgramId) : 0,
    usingManualFilter ? Number(appliedFilter.semester) : 0,
    usingManualFilter ? appliedFilter.academicYear : "",
  );
  const { data: entries = [], isLoading } = usingManualFilter ? manualQuery : currentYearQuery;

  // The zero-click default view can span multiple published versions at once (an assistant
  // teaching across several programs/semesters) — a single-version PDF export is only
  // unambiguous when every visible entry belongs to the same version.
  const entryVersionIds = new Set(entries.map((e) => e.versionId));
  const exportableVersionId = entryVersionIds.size === 1 ? entries[0]?.versionId : undefined;

  const handleExportPdf = async () => {
    if (!exportableVersionId) { showToast(t("myTimetable.noEntriesForExport"), false); return; }
    try {
      await timetableService.downloadVersionPdf(exportableVersionId);
    } catch {
      showToast(t("versions.exportError"), false);
    }
  };

  const openFilterPanel = () => {
    setFilterDraft(appliedFilter ?? defaultTimetableFilter());
    setFilterPanelOpen(true);
  };

  const applyFilter = () => {
    if (!filterDraft.studyProgramId || !filterDraft.academicYear.trim()) return;
    setAppliedFilter({ ...filterDraft, academicYear: filterDraft.academicYear.trim() });
    setFilterPanelOpen(false);
  };

  const resetFilter = () => {
    setAppliedFilter(null);
    setFilterDraft(defaultTimetableFilter());
    setFilterPanelOpen(false);
  };

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      <PageHeader
        title={t("myTimetable.title")}
        subtitle={t("myTimetable.subtitle")}
        icon={<Icon.CalendarMonth size={20} />}
        actions={(
          <>
            <Button variant="primary" size="sm" icon={<Icon.SlidersHorizontal size={13} />} onClick={openFilterPanel}>
              {t("myTimetable.filterAction")}
            </Button>
            {exportableVersionId && (
              <Button variant="secondary" size="sm" icon={<Icon.Download size={13} />} onClick={handleExportPdf}>
                {t("versions.exportPdf")}
              </Button>
            )}
          </>
        )}
        aside={<InfoBanner text={t("myTimetable.info")} />}
      />

      <WeeklyTimetableGrid
        entries={entries}
        isLoading={isLoading}
        onRequestChange={setChangeRequestTarget}
      />

      <SidePanel
        isOpen={filterPanelOpen}
        onClose={() => setFilterPanelOpen(false)}
        title={t("myTimetable.filterTitle")}
        subtitle={t("myTimetable.filterSubtitle")}
        icon={<Icon.SlidersHorizontal size={18} className="text-primary-300" />}
        closeLabel={t("form.cancel")}
        width="md"
        footer={(
          <div className="flex gap-2">
            <Button
              variant="primary"
              fullWidth
              icon={<Icon.Check size={14} />}
              onClick={applyFilter}
              disabled={!filterDraft.studyProgramId || !filterDraft.academicYear.trim()}
            >
              {t("myTimetable.applyFilters")}
            </Button>
            <Button variant="secondary" fullWidth icon={<Icon.RotateCcw size={14} />} onClick={resetFilter}>
              {t("myTimetable.resetFilters")}
            </Button>
          </div>
        )}
      >
        <div className="space-y-5">
          <Field label={t("generate.studyProgramLabel")}>
            <Select
              aria-label={t("generate.studyProgramLabel")}
              value={filterDraft.studyProgramId}
              onChange={(e) => setFilterDraft((current) => ({ ...current, studyProgramId: e.target.value }))}
              className={iS}
            >
              <option value="">{t("generate.selectStudyProgram")}</option>
              {studyPrograms.map((sp: { id: number; name: string }) => (
                <option key={sp.id} value={sp.id}>{sp.name}</option>
              ))}
            </Select>
          </Field>
          <div className="space-y-2">
            <label className="block text-2xs font-bold uppercase tracking-[0.08em] text-txt-3">
              {t("generate.semesterLabel")}
            </label>
            <div className="grid grid-cols-8 overflow-hidden rounded-2xl border border-border-hi bg-ink-400 p-1">
              {Array.from({ length: 8 }, (_, index) => {
                const semester = String(index + 1);
                const selected = filterDraft.semester === semester;
                return (
                  <button
                    key={semester}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilterDraft((current) => ({ ...current, semester }))}
                    className={`relative flex h-11 min-w-0 items-center justify-center rounded-xl border-r border-border/45 text-base font-semibold transition-[background-color,color] duration-200 ease-out last:border-r-0 after:absolute after:bottom-1 after:h-0.5 after:rounded-full after:bg-primary-300 after:transition-[opacity,inset] after:duration-200 after:ease-out ${
                      selected
                        ? "bg-ink-100 text-txt-1 after:inset-x-2 after:opacity-100"
                        : "text-txt-2 after:inset-x-5 after:opacity-0 hover:bg-ink-300/70 hover:text-txt-1"
                    }`}
                  >
                    {semester}
                  </button>
                );
              })}
            </div>
          </div>
          <Field label={t("generate.academicYearLabel")}>
            <Select
              aria-label={t("generate.academicYearLabel")}
              value={filterDraft.academicYear}
              onChange={(e) => setFilterDraft((current) => ({ ...current, academicYear: e.target.value }))}
              className={iS}
            >
              {ACADEMIC_YEAR_OPTIONS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </Select>
          </Field>
        </div>
      </SidePanel>

      <ChangeRequestForm
        entry={changeRequestTarget}
        onDone={(ok) => { setChangeRequestTarget(null); if (ok) showToast(t("changeRequest.sent"), true); }}
      />
    </div>
  );
}
