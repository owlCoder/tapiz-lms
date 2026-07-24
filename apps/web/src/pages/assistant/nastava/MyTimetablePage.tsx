import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { authService } from "../../../features/auth";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type { TimetableEntryWithNamesDto } from "@tapizlabs/sdk/timetable";
import { ChangeRequestForm, WeeklyTimetableGrid, useMyTimetable } from "../../../features/timetable";
import { useToast } from "../../../shared/hooks/useToast";
import { adminInputClass as iS, Field } from "../../../features/admin";

export default function MyTimetablePage() {
  const { t } = useTranslation("timetable");
  const { user } = useAuth();
  const { showToast } = useToast();
  const facultyId = user?.facultyId ?? 0;

  const { data: studyPrograms = [] } = useQuery({
    queryKey: ["auth", "studyPrograms", facultyId],
    queryFn: () => authService.getStudyProgramsByFaculty(facultyId).then((r) => r.data),
    enabled: facultyId > 0,
  });

  const [studyProgramId, setStudyProgramId] = useState("");
  const [semester, setSemester] = useState("1");
  const [academicYear, setAcademicYear] = useState("");
  const [changeRequestTarget, setChangeRequestTarget] = useState<TimetableEntryWithNamesDto | null>(null);

  const { data: entries = [], isLoading } = useMyTimetable(
    studyProgramId ? Number(studyProgramId) : 0,
    Number(semester),
    academicYear,
  );

  const handleExportPdf = async () => {
    // Personal export uses the same version PDF as FM — resolved server-side from the published
    // version for this study program/semester/year; the assistant only needs the versionId, which
    // isn't exposed on `myTimetable` entries directly, so we look it up via the entries' versionId.
    const versionId = entries[0]?.versionId;
    if (!versionId) { showToast(t("myTimetable.noEntriesForExport"), false); return; }
    try {
      await timetableService.downloadVersionPdf(versionId);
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
        action={entries.length > 0 ? (
          <Button variant="secondary" size="sm" icon={<Icon.Download size={13} />} onClick={handleExportPdf}>
            {t("versions.exportPdf")}
          </Button>
        ) : undefined}
        aside={<InfoBanner text={t("myTimetable.info")} />}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label={t("generate.studyProgramLabel")}>
          <select value={studyProgramId} onChange={(e) => setStudyProgramId(e.target.value)} className={iS}>
            <option value="">{t("generate.selectStudyProgram")}</option>
            {studyPrograms.map((sp: { id: number; name: string }) => (
              <option key={sp.id} value={sp.id}>{sp.name}</option>
            ))}
          </select>
        </Field>
        <Field label={t("generate.semesterLabel")}>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className={iS}>
            {Array.from({ length: 8 }, (_, i) => i + 1).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label={t("generate.academicYearLabel")}>
          <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={iS} placeholder="2026/27" maxLength={9} />
        </Field>
      </div>

      {studyProgramId && academicYear ? (
        <WeeklyTimetableGrid
          entries={entries}
          isLoading={isLoading}
          onRequestChange={setChangeRequestTarget}
        />
      ) : (
        <InfoBanner text={t("myTimetable.selectFilters")} />
      )}

      <ChangeRequestForm
        entry={changeRequestTarget}
        onDone={(ok) => { setChangeRequestTarget(null); if (ok) showToast(t("changeRequest.sent"), true); }}
      />
    </div>
  );
}
