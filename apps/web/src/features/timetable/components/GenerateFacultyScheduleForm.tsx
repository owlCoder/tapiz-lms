import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Checkbox, FormError, InfoBanner, Select, SidePanel, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { resourceBookingService, type RoomDto } from "@tapizlabs/sdk/resource-booking";
import type { SolverDiagnostic } from "@tapizlabs/sdk/timetable";
import {
  facultyManagerService,
  type FMDepartmentSubject,
  type StudyProgram,
} from "../../facultyManager";
import { adminInputClass as inputClass, Field } from "../../admin";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useGenerateFacultySchedule } from "../hooks/useTimetable";

interface FacultyPlanDraft {
  key: number;
  studyProgramId: number | null;
  semester: number;
  label: string;
  studentCount: number;
  subjectIds: number[];
  preferredRoomIds: number[];
}

const createPlan = (key: number): FacultyPlanDraft => ({
  key,
  studyProgramId: null,
  semester: 1,
  label: "",
  studentCount: 30,
  subjectIds: [],
  preferredRoomIds: [],
});

interface Props {
  isOpen: boolean;
  onDone: (ok: boolean, versionCount?: number, unscheduledCount?: number) => void;
}

/**
 * Faculty-wide generation is deliberately a separate workflow from the single-program form.
 * Every card becomes one program/semester plan, while the server solves all cards in one MILP
 * model so a room or instructor can never be double-booked between programs.
 */
export function GenerateFacultyScheduleForm({ isOpen, onDone }: Props) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();
  const [academicYear, setAcademicYear] = useState("");
  const [includeSaturday, setIncludeSaturday] = useState(false);
  const [plans, setPlans] = useState<FacultyPlanDraft[]>([createPlan(1), createPlan(2)]);
  const [nextKey, setNextKey] = useState(3);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<SolverDiagnostic[] | null>(null);

  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((response) => response.data),
  });
  const { data: subjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((response) => response.data),
  });
  const { data: rooms = [] } = useQuery<RoomDto[]>({
    queryKey: ["resource-booking", "rooms"],
    queryFn: () => resourceBookingService.listRooms().then((response) => response.data),
  });
  const { mutate: generate, isPending } = useGenerateFacultySchedule();

  const updatePlan = (key: number, patch: Partial<FacultyPlanDraft>) => {
    setPlans((current) => current.map((plan) => plan.key === key ? { ...plan, ...patch } : plan));
  };

  const toggleSubject = (plan: FacultyPlanDraft, subjectId: number) => {
    updatePlan(plan.key, {
      subjectIds: plan.subjectIds.includes(subjectId)
        ? plan.subjectIds.filter((id) => id !== subjectId)
        : [...plan.subjectIds, subjectId],
    });
  };

  const toggleRoom = (plan: FacultyPlanDraft, roomId: number) => {
    updatePlan(plan.key, {
      preferredRoomIds: plan.preferredRoomIds.includes(roomId)
        ? plan.preferredRoomIds.filter((id) => id !== roomId)
        : [...plan.preferredRoomIds, roomId],
    });
  };

  const addPlan = () => {
    setPlans((current) => [...current, createPlan(nextKey)]);
    setNextKey((current) => current + 1);
  };

  const handleSubmit = () => {
    setError(null);
    setDiagnostics(null);
    if (!academicYear.trim()) { setError(t("generate.academicYearRequired")); return; }
    if (plans.length < 2) { setError(t("facultyGenerate.minimumPlans")); return; }
    if (plans.some((plan) => plan.studyProgramId == null || plan.subjectIds.length === 0)) {
      setError(t("facultyGenerate.planRequired"));
      return;
    }
    const duplicateKeys = new Set<string>();
    for (const plan of plans) {
      const key = `${plan.studyProgramId}:${plan.semester}`;
      if (duplicateKeys.has(key)) { setError(t("facultyGenerate.duplicatePlan")); return; }
      duplicateKeys.add(key);
    }

    generate({
      academicYear: academicYear.trim(),
      includeSaturday,
      plans: plans.map((plan) => ({
        studyProgramId: plan.studyProgramId!,
        semester: plan.semester,
        label: plan.label.trim(),
        preferredRoomIds: plan.preferredRoomIds,
        workloads: plan.subjectIds.map((subjectId) => {
          const subject = subjects.find((candidate) => candidate.id === subjectId);
          return {
            subjectId,
            studentCount: plan.studentCount,
            instructorIds: subject ? [subject.assistant_id] : [],
          };
        }),
      })),
    }, {
      onSuccess: (result) => {
        if (result.status === "infeasible") { setDiagnostics(result.diagnostics); return; }
        onDone(true, result.versions.length, result.unscheduled.length);
      },
      onError: (cause) => setError(resolveApiError(cause, t("generate.error"))),
    });
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("facultyGenerate.title")}
      subtitle={t("facultyGenerate.subtitle")}
      icon={<Icon.Faculty size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={diagnostics ? (
        <Button fullWidth variant="secondary" icon={<Icon.ArrowLeft size={14} />} onClick={() => setDiagnostics(null)}>
          {t("generate.backToForm")}
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button fullWidth loading={isPending} icon={<Icon.Zap size={14} />} onClick={handleSubmit}>
            {isPending ? t("generate.generating") : t("facultyGenerate.generate")}
          </Button>
          <Button fullWidth variant="secondary" icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      )}
    >
      {diagnostics ? (
        <div className="space-y-3">
          <InfoBanner title={t("generate.infeasibleTitle")} description={t("generate.infeasibleSubtitle")} />
          {diagnostics.map((diagnostic, index) => (
            <Surface key={`${diagnostic.code}-${index}`} padding="sm" radius="lg" className="border-warn/40 bg-warn/5">
              <p className="text-sm font-semibold text-txt-1">{diagnostic.message}</p>
              {diagnostic.suggestions.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-txt-3">
                  {diagnostic.suggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}
                </ul>
              )}
            </Surface>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <InfoBanner title={t("facultyGenerate.infoTitle")} description={t("facultyGenerate.infoDescription")} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("generate.academicYearLabel")}>
              <input className={inputClass} value={academicYear} maxLength={9} placeholder="2026/27" onChange={(event) => setAcademicYear(event.target.value)} />
            </Field>
            <Field label={t("facultyGenerate.saturdayLabel")}>
              <label className="flex h-10 items-center gap-2 rounded-xl border border-border/60 px-3">
                <Checkbox checked={includeSaturday} onChange={() => setIncludeSaturday((value) => !value)} size="md" />
                <span className="text-xs text-txt-2">{t("facultyGenerate.saturdayHint")}</span>
              </label>
            </Field>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-txt-1">{t("facultyGenerate.plansTitle")}</p>
              <p className="text-xs text-txt-4">{t("facultyGenerate.plansHint")}</p>
            </div>
            <Button variant="secondary" size="xs" icon={<Icon.Plus size={12} />} onClick={addPlan}>
              {t("facultyGenerate.addPlan")}
            </Button>
          </div>

          {plans.map((plan, index) => {
            const programSubjects = subjects.filter((subject) => subject.isActive && subject.studyProgramId === plan.studyProgramId);
            return (
              <Surface key={plan.key} padding="sm" radius="lg" className="space-y-3 border-border/70">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-txt-3">
                    {t("facultyGenerate.planNumber", { count: index + 1 })}
                  </p>
                  {plans.length > 2 && (
                    <Button variant="outline-danger" size="xs" iconOnly title={t("table.delete")} icon={<Icon.Trash size={12} />} onClick={() => setPlans((current) => current.filter((candidate) => candidate.key !== plan.key))} />
                  )}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
                  <Select
                    className={inputClass}
                    value={plan.studyProgramId ?? ""}
                    onChange={(event) => updatePlan(plan.key, { studyProgramId: Number(event.target.value) || null, subjectIds: [] })}
                  >
                    <option value="">{t("generate.selectStudyProgram")}</option>
                    {studyPrograms.filter((program) => program.isActive !== false).map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
                  </Select>
                  <Select className={inputClass} value={plan.semester} onChange={(event) => updatePlan(plan.key, { semester: Number(event.target.value) })}>
                    {Array.from({ length: 8 }, (_, semester) => semester + 1).map((semester) => <option key={semester} value={semester}>{t("facultyGenerate.semesterShort", { count: semester })}</option>)}
                  </Select>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
                  <input className={inputClass} value={plan.label} placeholder={t("generate.labelPlaceholder")} onChange={(event) => updatePlan(plan.key, { label: event.target.value })} />
                  <input className={inputClass} type="number" min={1} max={2000} value={plan.studentCount} title={t("generate.studentCountLabel")} onChange={(event) => updatePlan(plan.key, { studentCount: Number(event.target.value) })} />
                </div>

                {plan.studyProgramId != null && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-txt-3">{t("facultyGenerate.subjectsLabel")}</p>
                    {programSubjects.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-txt-4">{t("facultyGenerate.noSubjects")}</p>
                    ) : (
                      <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {programSubjects.map((subject) => (
                          <label key={subject.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border/40 px-2.5 py-2 hover:border-border">
                            <Checkbox checked={plan.subjectIds.includes(subject.id)} onChange={() => toggleSubject(plan, subject.id)} size="md" />
                            <span className="min-w-0 truncate text-xs text-txt-2">{subject.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {rooms.some((room) => room.isActive) && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-txt-3">{t("generate.preferredRoomsLabel")}</p>
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                      {rooms.filter((room) => room.isActive).map((room) => {
                        const selected = plan.preferredRoomIds.includes(room.id);
                        return (
                          <button
                            key={room.id}
                            type="button"
                            className={`rounded-full border px-2.5 py-1 text-2xs font-semibold transition-colors ${selected ? "border-primary-300/70 bg-primary-300/10 text-primary-200" : "border-border/50 text-txt-3 hover:border-border"}`}
                            onClick={() => toggleRoom(plan, room.id)}
                          >
                            {room.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Surface>
            );
          })}
          <FormError message={error} />
        </div>
      )}
    </SidePanel>
  );
}
