import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { SolverDiagnostic, TimetableSessionType } from "@tapizlabs/sdk/timetable";
import { facultyManagerService, type FMAssistantRow, type FMDepartmentSubject, type StudyProgram } from "../../facultyManager";
import { useGenerateTimetableVersion, useTimetableVersions } from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, InfoBanner, Select, SidePanel, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

interface RequirementRow {
  subjectId: number;
  sessionType: TimetableSessionType;
  groupCount: number;
  instructorIds: number[];
}

/** A subject filled in via its weekly fond ("fond časova", e.g. 2+2+0) instead of manual session-type rows. */
interface WorkloadRow {
  subjectId: number;
  studentCount: number;
  instructorIds: number[];
}

const SESSION_TYPES: TimetableSessionType[] = ["lecture", "exercise_computer", "exercise_auditory", "other"];

/** Mirrors `apps/api`'s `solver/workloadExpansion.ts` MAX_GROUP_SIZE — kept in sync for the live client-side preview only; the server independently recomputes the authoritative group count at generate-time. */
const MAX_GROUP_SIZE: Partial<Record<TimetableSessionType, number>> = {
  exercise_auditory: 32,
  exercise_computer: 16,
};

/** Client-side preview mirroring `expandWorkloadToRequirements` — never trusted for the actual write, just instant feedback while the FM types. */
function previewWorkloadGroups(weeklyHours: Record<string, number>, studentCount: number): { sessionType: TimetableSessionType; groupCount: number }[] {
  const rows: { sessionType: TimetableSessionType; groupCount: number }[] = [];
  for (const [sessionType, hours] of Object.entries(weeklyHours)) {
    if (!hours || hours <= 0) continue;
    const maxGroupSize = MAX_GROUP_SIZE[sessionType as TimetableSessionType];
    const groupCount = maxGroupSize != null && studentCount > 0 ? Math.max(1, Math.ceil(studentCount / maxGroupSize)) : 1;
    rows.push({ sessionType: sessionType as TimetableSessionType, groupCount });
  }
  return rows;
}

interface GenerateVersionFormProps {
  isOpen: boolean;
  /** `unappliedLockCount` > 0 means pins from the base version could not be kept. */
  onDone: (ok: boolean, unappliedLockCount?: number) => void;
}

export function GenerateVersionForm({ isOpen, onDone }: GenerateVersionFormProps) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();

  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const [studyProgramId, setStudyProgramId] = useState("");
  const [semester, setSemester] = useState("1");
  const [academicYear, setAcademicYear] = useState("");
  const [label, setLabel] = useState("");
  const [workloads, setWorkloads] = useState<WorkloadRow[]>([]);
  const [requirements, setRequirements] = useState<RequirementRow[]>([]);
  const [showManual, setShowManual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<SolverDiagnostic[] | null>(null);
  // Which existing version's pinned slots to keep. "" = generate from scratch.
  const [basedOnVersionId, setBasedOnVersionId] = useState("");

  // All subjects for the manual-add picker (unfiltered) — kept separate from the
  // program-scoped query below since manual rows may reference any faculty subject.
  const { data: allSubjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((r) => r.data),
  });
  // Subjects belonging to the selected program — drives the auto-populate effect below.
  const { data: programSubjects, isSuccess: programSubjectsLoaded } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects", studyProgramId],
    queryFn: () => facultyManagerService.getDepartmentSubjects(Number(studyProgramId)).then((r) => r.data),
    enabled: studyProgramId !== "",
  });
  const subjects = allSubjects;

  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  // Auto-populate workload rows from the selected program's subjects (one row per subject with a
  // non-empty weeklyHours fond) once per program selection, only after that program's subjects
  // have actually loaded — guards on the resolved query, not just the id change, so this doesn't
  // fire prematurely with the previous program's (or empty) data mid-fetch. The FM can still
  // remove/add rows afterward via the existing workload editor; this only seeds the initial set.
  const autoPopulatedForProgram = useRef<string | null>(null);
  useEffect(() => {
    if (studyProgramId === "" || !programSubjectsLoaded || studyProgramId === autoPopulatedForProgram.current) return;
    autoPopulatedForProgram.current = studyProgramId;
    const eligible = (programSubjects ?? []).filter((s) => Object.values(s.weeklyHours ?? {}).some((h) => h > 0));
    setWorkloads(eligible.map((s) => ({ subjectId: s.id, studentCount: 30, instructorIds: [] })));
  }, [studyProgramId, programSubjects, programSubjectsLoaded]);

  const { mutate: generate, isPending } = useGenerateTimetableVersion();

  // Only versions for the same program/semester/year can donate locks — the backend rejects any
  // other base, so offering one here would just produce an error the FM can't act on.
  const { data: versions = [] } = useTimetableVersions();
  const lockSourceVersions = versions.filter((v) =>
    studyProgramId !== ""
    && v.studyProgramId === Number(studyProgramId)
    && v.semester === Number(semester)
    && v.academicYear === academicYear.trim());

  // Derived rather than stored: changing the program/semester/year can invalidate the chosen base,
  // and resolving that here avoids a state write during render.
  const effectiveBasedOnVersionId = lockSourceVersions.some((v) => String(v.id) === basedOnVersionId)
    ? basedOnVersionId
    : "";

  const subjectsById = new Map(subjects.map((s) => [s.id, s]));

  const addWorkload = () => {
    if (subjects.length === 0) return;
    setWorkloads((prev) => [...prev, { subjectId: subjects[0].id, studentCount: 30, instructorIds: [] }]);
  };
  const updateWorkload = (index: number, patch: Partial<WorkloadRow>) => {
    setWorkloads((prev) => prev.map((w, i) => (i === index ? { ...w, ...patch } : w)));
  };
  const removeWorkload = (index: number) => {
    setWorkloads((prev) => prev.filter((_, i) => i !== index));
  };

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
    setDiagnostics(null);
    if (!studyProgramId) { setError(t("generate.studyProgramRequired")); return; }
    if (!academicYear.trim()) { setError(t("generate.academicYearRequired")); return; }
    if (requirements.length === 0 && workloads.length === 0) { setError(t("generate.requirementsRequired")); return; }

    generate(
      {
        studyProgramId: Number(studyProgramId),
        semester: Number(semester),
        academicYear: academicYear.trim(),
        label: label.trim(),
        requirements,
        workloads,
        ...(effectiveBasedOnVersionId !== "" ? { basedOnVersionId: Number(effectiveBasedOnVersionId) } : {}),
      },
      {
        onSuccess: (result) => {
          if (result.status === "infeasible") {
            setDiagnostics(result.diagnostics);
          } else {
            // Report dropped pins instead of a clean success: the new schedule is missing slots
            // the FM had fixed, and they'd otherwise only find out by re-checking each one.
            onDone(true, result.unappliedLockCount);
          }
        },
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
        diagnostics ? null : (
          <div className="flex gap-2">
            <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
              {isPending ? t("generate.generating") : t("generate.generate")}
            </Button>
            <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
              {t("form.cancel")}
            </Button>
          </div>
        )
      }
    >
      {diagnostics ? (
        <div className="space-y-4">
          <InfoBanner title={t("generate.infeasibleTitle")} description={t("generate.infeasibleSubtitle")} />
          <div className="space-y-3">
            {diagnostics.map((d, i) => (
              <Surface key={`${d.code}-${i}`} radius="lg" padding="sm" className="border-warn/40 bg-warn/5">
                <p className="text-sm font-medium text-txt-1">{d.message}</p>
                {d.suggestions.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs font-semibold text-txt-3">{t("generate.suggestionsLabel")}</p>
                    <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-txt-2">
                      {d.suggestions.map((s, si) => <li key={si}>{s}</li>)}
                    </ul>
                  </div>
                )}
              </Surface>
            ))}
          </div>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.ArrowLeft size={14} />} onClick={() => setDiagnostics(null)}>
            {t("generate.backToForm")}
          </Button>
        </div>
      ) : (
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label={t("generate.studyProgramLabel")}>
          <Select value={studyProgramId} onChange={(e) => setStudyProgramId(e.target.value)} className={iS}>
            <option value="">{t("generate.selectStudyProgram")}</option>
            {studyPrograms.map((sp) => (
              <option key={sp.id} value={sp.id}>{sp.name}</option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("generate.semesterLabel")}>
            <Select value={semester} onChange={(e) => setSemester(e.target.value)} className={iS}>
              {Array.from({ length: 8 }, (_, i) => i + 1).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("generate.academicYearLabel")}>
            <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={iS} placeholder="2026/27" maxLength={9} />
            <p className="mt-1 text-xs text-txt-4">{t("generate.academicYearHint")}</p>
          </Field>
        </div>

        <Field label={t("generate.labelLabel")}>
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className={iS} maxLength={200} placeholder={t("generate.labelPlaceholder")} />
        </Field>

        {lockSourceVersions.length > 0 && (
          <Field label={t("generate.basedOnLabel")}>
            <Select value={effectiveBasedOnVersionId} onChange={(e) => setBasedOnVersionId(e.target.value)} className={iS}>
              <option value="">{t("generate.basedOnNone")}</option>
              {lockSourceVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label.trim() !== "" ? v.label : t("generate.basedOnUnnamed", { id: v.id })}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-xs text-txt-4">{t("generate.basedOnHint")}</p>
          </Field>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-txt-3">{t("generate.workloadsLabel")}</span>
            <Button type="button" variant="secondary" size="xs" icon={<Icon.Plus size={12} />} onClick={addWorkload} disabled={subjects.length === 0}>
              {t("generate.addWorkload")}
            </Button>
          </div>
          {studyProgramId !== "" && <p className="text-xs text-txt-4">{t("generate.workloadsAutoHint")}</p>}

          {workloads.map((w, i) => {
            const subject = subjectsById.get(w.subjectId);
            const preview = subject ? previewWorkloadGroups(subject.weeklyHours ?? {}, w.studentCount) : [];
            return (
              <div key={i} className="space-y-2 rounded-xl border border-border/50 bg-ink-300/25 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Select value={w.subjectId} onChange={(e) => updateWorkload(i, { subjectId: Number(e.target.value) })} className={iS}>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </Select>
                  <Button
                    type="button"
                    variant="outline-danger"
                    size="xs"
                    iconOnly
                    title={t("table.delete")}
                    icon={<Icon.Trash size={12} />}
                    onClick={() => removeWorkload(i)}
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={w.studentCount}
                  onChange={(e) => updateWorkload(i, { studentCount: Number(e.target.value) })}
                  className={iS}
                  placeholder={t("generate.studentCountLabel")}
                />
                <Select
                  multiple
                  value={w.instructorIds.map(String)}
                  onChange={(e) => updateWorkload(i, { instructorIds: Array.from(e.target.selectedOptions, (o) => Number(o.value)) })}
                  className={iS}
                  size={Math.min(4, Math.max(2, assistants.length))}
                >
                  {assistants.map((a) => (
                    <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                  ))}
                </Select>
                {preview.length === 0 ? (
                  <p className="text-xs text-warn">{t("generate.noWeeklyHours")}</p>
                ) : (
                  <p className="text-xs text-txt-4">
                    {preview.map((p) => `${t(`sessionType.${p.sessionType}`)} × ${p.groupCount}`).join(" · ")}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <button type="button" className="text-xs font-semibold text-primary-300 underline-offset-2 hover:underline" onClick={() => setShowManual((v) => !v)}>
          {showManual ? t("generate.hideManual") : t("generate.showManual")}
        </button>

        {showManual && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-txt-3">{t("generate.requirementsLabel")}</span>
            <Button type="button" variant="secondary" size="xs" icon={<Icon.Plus size={12} />} onClick={addRequirement} disabled={subjects.length === 0}>
              {t("generate.addRequirement")}
            </Button>
          </div>

          {requirements.map((req, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-border/50 bg-ink-300/25 p-3">
              <div className="flex items-center justify-between gap-2">
                <Select value={req.subjectId} onChange={(e) => updateRequirement(i, { subjectId: Number(e.target.value) })} className={iS}>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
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
                <Select value={req.sessionType} onChange={(e) => updateRequirement(i, { sessionType: e.target.value as TimetableSessionType })} className={iS}>
                  {SESSION_TYPES.map((st) => (
                    <option key={st} value={st}>{t(`sessionType.${st}`)}</option>
                  ))}
                </Select>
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
              <Select
                multiple
                value={req.instructorIds.map(String)}
                onChange={(e) => updateRequirement(i, { instructorIds: Array.from(e.target.selectedOptions, (o) => Number(o.value)) })}
                className={iS}
                size={Math.min(4, Math.max(2, assistants.length))}
              >
                {assistants.map((a) => (
                  <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                ))}
              </Select>
            </div>
          ))}
        </div>
        )}

        <FormError message={error} />
      </form>
      )}
    </SidePanel>
  );
}
