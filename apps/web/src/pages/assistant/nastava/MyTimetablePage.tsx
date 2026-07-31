import { useNamespace } from "../../../i18n/useNamespace";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { authService } from "../../../features/auth";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type { TimetableEntryWithNamesDto } from "@tapizlabs/sdk/timetable";
import { ChangeRequestForm, WeeklyTimetableGrid, useMyTimetable, useMyTimetableForYear } from "../../../features/timetable";
import { useToast } from "../../../shared/hooks/useToast";
import { adminInputClass as iS, Field } from "../../../features/admin";
import { getCurrentAcademicYear } from "../../../utils/academicYear";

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
  const [showFilters, setShowFilters] = useState(false);
  const [studyProgramId, setStudyProgramId] = useState("");
  const [semester, setSemester] = useState("1");
  const [academicYear, setAcademicYear] = useState(getCurrentAcademicYear());
  const [changeRequestTarget, setChangeRequestTarget] = useState<TimetableEntryWithNamesDto | null>(null);

  const usingManualFilter = showFilters && studyProgramId !== "";
  const currentYearQuery = useMyTimetableForYear(usingManualFilter ? "" : academicYear);
  const manualQuery = useMyTimetable(
    usingManualFilter ? Number(studyProgramId) : 0,
    Number(semester),
    academicYear,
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

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      <PageHeader
        title={t("myTimetable.title")}
        subtitle={t("myTimetable.subtitle")}
        icon={<Icon.CalendarMonth size={20} />}
        action={exportableVersionId ? (
          <Button variant="secondary" size="sm" icon={<Icon.Download size={13} />} onClick={handleExportPdf}>
            {t("versions.exportPdf")}
          </Button>
        ) : undefined}
        aside={<InfoBanner text={t("myTimetable.info")} />}
      />

      <button
        type="button"
        className="self-start text-xs font-semibold text-primary-300 underline-offset-2 hover:underline"
        onClick={() => setShowFilters((v) => !v)}
      >
        {showFilters ? t("myTimetable.hideFilters") : t("myTimetable.showFilters")}
      </button>

      {showFilters && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label={t("generate.studyProgramLabel")}>
            <Select value={studyProgramId} onChange={(e) => setStudyProgramId(e.target.value)} className={iS}>
              <option value="">{t("generate.selectStudyProgram")}</option>
              {studyPrograms.map((sp: { id: number; name: string }) => (
                <option key={sp.id} value={sp.id}>{sp.name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("generate.semesterLabel")}>
            <Select value={semester} onChange={(e) => setSemester(e.target.value)} className={iS}>
              {Array.from({ length: 8 }, (_, i) => i + 1).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("generate.academicYearLabel")}>
            <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={iS} placeholder="2026/27" maxLength={9} />
          </Field>
        </div>
      )}

      {usingManualFilter && !academicYear ? (
        <InfoBanner text={t("myTimetable.selectFilters")} />
      ) : (
        <WeeklyTimetableGrid
          entries={entries}
          isLoading={isLoading}
          onRequestChange={setChangeRequestTarget}
        />
      )}

      <ChangeRequestForm
        entry={changeRequestTarget}
        onDone={(ok) => { setChangeRequestTarget(null); if (ok) showToast(t("changeRequest.sent"), true); }}
      />
    </div>
  );
}
