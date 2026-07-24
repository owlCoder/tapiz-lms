import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { TimetableSessionType } from "@tapizlabs/sdk/timetable";
import { facultyManagerService, type FMAssistantRow, type FMDepartmentSubject, type StudyProgram } from "../../facultyManager";
import { useGenerateTimetableVersion } from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

interface RequirementRow {
  subjectId: number;
  sessionType: TimetableSessionType;
  groupCount: number;
  instructorIds: number[];
}

const SESSION_TYPES: TimetableSessionType[] = ["lecture", "exercise_computer", "exercise_auditory", "other"];

interface GenerateVersionFormProps {
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

export function GenerateVersionForm({ isOpen, onDone }: GenerateVersionFormProps) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();

  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });
  const { data: subjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((r) => r.data),
  });
  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const [studyProgramId, setStudyProgramId] = useState("");
  const [semester, setSemester] = useState("1");
  const [academicYear, setAcademicYear] = useState("");
  const [label, setLabel] = useState("");
  const [requirements, setRequirements] = useState<RequirementRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { mutate: generate, isPending } = useGenerateTimetableVersion();

  const addRequirement = () => {
    if (subjects.length === 0) return;
    setRequirements((prev) => [...prev, { subjectId: subjects[0].id, sessionType: "lecture", groupCount: 1, instructorIds: [] }]);
  };

  const updateRequirement = (index: number, patch: Partial<RequirementRow>) => {
    setRequirements((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const removeRequirement = (index: number) => {
    setRequirements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    setError(null);
    if (!studyProgramId) { setError(t("generate.studyProgramRequired")); return; }
    if (!academicYear.trim()) { setError(t("generate.academicYearRequired")); return; }
    if (requirements.length === 0) { setError(t("generate.requirementsRequired")); return; }

    generate(
      {
        studyProgramId: Number(studyProgramId),
        semester: Number(semester),
        academicYear: academicYear.trim(),
        label: label.trim(),
        requirements,
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("generate.error"))),
      },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("generate.title")}
      subtitle={t("generate.subtitle")}
      icon={<Icon.Zap size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("generate.generating") : t("generate.generate")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label={t("generate.studyProgramLabel")}>
          <select value={studyProgramId} onChange={(e) => setStudyProgramId(e.target.value)} className={iS}>
            <option value="">{t("generate.selectStudyProgram")}</option>
            {studyPrograms.map((sp) => (
              <option key={sp.id} value={sp.id}>{sp.name}</option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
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

        <Field label={t("generate.labelLabel")}>
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className={iS} maxLength={200} placeholder={t("generate.labelPlaceholder")} />
        </Field>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-txt-3">{t("generate.requirementsLabel")}</span>
            <Button type="button" variant="secondary" size="xs" icon={<Icon.Plus size={12} />} onClick={addRequirement} disabled={subjects.length === 0}>
              {t("generate.addRequirement")}
            </Button>
          </div>

          {requirements.map((req, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-border bg-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <select value={req.subjectId} onChange={(e) => updateRequirement(i, { subjectId: Number(e.target.value) })} className={iS}>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="outline-danger"
                  size="xs"
                  iconOnly
                  title={t("table.delete")}
                  icon={<Icon.Trash size={12} />}
                  onClick={() => removeRequirement(i)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={req.sessionType} onChange={(e) => updateRequirement(i, { sessionType: e.target.value as TimetableSessionType })} className={iS}>
                  {SESSION_TYPES.map((st) => (
                    <option key={st} value={st}>{t(`sessionType.${st}`)}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={req.groupCount}
                  onChange={(e) => updateRequirement(i, { groupCount: Number(e.target.value) })}
                  className={iS}
                  placeholder={t("generate.groupCountLabel")}
                />
              </div>
              <select
                multiple
                value={req.instructorIds.map(String)}
                onChange={(e) => updateRequirement(i, { instructorIds: Array.from(e.target.selectedOptions, (o) => Number(o.value)) })}
                className={iS}
                size={Math.min(4, Math.max(2, assistants.length))}
              >
                {assistants.map((a) => (
                  <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
