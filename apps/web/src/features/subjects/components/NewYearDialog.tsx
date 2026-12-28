import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { subjectService, type SubjectTemplateCopyOptions } from "@stative/sdk/subjects";
import { ArrowLeft, ArrowRight, BaseModal, Button, Check, CopyPlus, FormError, GitCompare, RefreshCw, X } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { followingAcademicYear, type Course } from "../../../shared/models/courses";
import type { Subject } from "../../../shared/models/Subject";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { getCurrentAcademicYear } from "../../../utils/academicYear";
import { useCreateNewYear } from "../hooks/useCreateNewYear";
import { useSubjectAssistants, useSubjectStudents } from "../hooks/useSubjectQueries";
import { useYearSheets } from "../hooks/useYearSheets";
import { candidatesOf, newYearOptions } from "../models/newYear";
import { toggled } from "../models/toggled";
import { NewYearResult } from "./NewYearResult";
import { NewYearSettingsStep } from "./NewYearSettingsStep";
import { NewYearStudentsStep } from "./NewYearStudentsStep";

interface NewYearDialogProps {
  course: Course<Subject>;
  onClose: () => void;
  /** The new year exists; `review` asks to see the carried points next to the old ones. */
  onCreated: (subject: Subject, review: boolean) => void;
}

/** Makes the next academic year of a course from its newest one. */
export function NewYearDialog({ course, onClose, onCreated }: NewYearDialogProps) {
  const { t } = useNamespace("subjects");
  // Both are fixed when the dialog opens: the new year joins the course while it is still running.
  const [source] = useState(() => course.latest);
  const [years] = useState(() => newYearOptions(
    course.years.map((year) => year.academicYear),
    course.latest.academicYear,
    followingAcademicYear(getCurrentAcademicYear())!,
  ));

  const [step, setStep] = useState<"settings" | "students">("settings");
  const [academicYear, setAcademicYear] = useState(years[0]!);
  const [options, setOptions] = useState<Required<SubjectTemplateCopyOptions>>({
    copySyllabus: true, copyScoreSheet: true, copyQuizzes: false, copyForms: false,
    copyMaterials: false, copyPostTemplates: false, shiftDeadlines: true,
  });
  // Null until a box is touched: the whole teaching team comes along.
  const [chosenAssistants, setChosenAssistants] = useState<Set<number> | null>(null);
  const [studentIds, setStudentIds] = useState<Set<number>>(new Set());
  const [columnIds, setColumnIds] = useState<Set<number>>(new Set());

  const sheets = useYearSheets(source.id);
  const enrolled = useSubjectStudents(source.id);
  const assistants = useSubjectAssistants(source.id);
  const preview = useQuery({
    queryKey: ["subjects", source.id, "template-preview", academicYear],
    queryFn: () => subjectService.previewTemplate(source.id, academicYear),
  });
  const { state, run } = useCreateNewYear();

  const team = assistants.data ?? [];
  const assistantIds = chosenAssistants ?? new Set(team.filter((member) => !member.isOwner).map((member) => member.id));
  const students = candidatesOf(enrolled.data ?? [], sheets.data ?? []);
  const unlinkedRows = (sheets.data ?? []).reduce((most, sheet) => Math.max(most, sheet.rows.filter((row) => row.studentId === null).length), 0);
  const carried = options.copyScoreSheet ? columnIds : new Set<number>();
  const loading = sheets.isLoading || enrolled.isLoading;
  const failed = sheets.isError || enrolled.isError;
  const started = state.status !== "idle";
  const running = state.status === "running";

  const create = () => void run({
    payload: {
      templateSubjectId: source.id,
      name: source.name,
      code: source.code,
      academicYear,
      smer: source.smer,
      studyProgramId: source.studyProgramId,
      absenceThreshold: source.absenceThreshold,
      sessionTypeLimits: source.sessionTypeLimits ?? {},
      weeklyHours: source.weeklyHours ?? {},
      minAttendancePct: source.minAttendancePct,
      qrRotateIntervalSec: source.qrRotateIntervalSec,
      // The owner of the old year keeps access too; the server leaves out whoever is creating.
      copyAssistantIds: [...assistantIds, ...team.filter((member) => member.isOwner).map((member) => member.id)],
      ...options,
    },
    studentIds: [...studentIds],
    sources: sheets.data ?? [],
    columnIds: carried,
  });

  const close = () => {
    if (running) return;
    if (state.subject) onCreated(state.subject, false);
    else onClose();
  };

  return (
    <BaseModal
      isOpen
      onClose={close}
      size={step === "students" && !started ? "2xl" : "xl"}
      icon={<CopyPlus size={18} />}
      title={t("newYear.title")}
      subtitle={t("newYear.subtitle", { name: source.name, year: source.academicYear })}
      closeOnBackdrop={false}
      closeOnEscape={!running}
      footer={started ? (
        <>
          {state.status === "failed" && <Button variant="secondary" icon={<X size={15} />} onClick={close}>{t("enrollment.close")}</Button>}
          {state.status === "failed" && <Button variant="primary" icon={<RefreshCw size={15} />} onClick={create}>{t("newYear.retry")}</Button>}
          {running && <Button variant="primary" loading disabled>{t("newYear.working")}</Button>}
          {state.status === "done" && state.transferred > 0 && (
            <Button variant="secondary" icon={<GitCompare size={15} />} onClick={() => onCreated(state.subject!, true)}>{t("years.review")}</Button>
          )}
          {state.status === "done" && <Button variant="primary" icon={<Check size={15} />} onClick={close}>{t("newYear.finish")}</Button>}
        </>
      ) : step === "settings" ? (
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("form.cancel")}</Button>
          <Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => setStep("students")}>{t("newYear.next")}</Button>
        </>
      ) : (
        <>
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setStep("settings")}>{t("newYear.back")}</Button>
          <Button variant="primary" icon={<CopyPlus size={15} />} disabled={loading || failed} onClick={create}><span className="whitespace-nowrap">{t("newYear.create", { year: academicYear })}</span></Button>
        </>
      )}
    >
      {started ? (
        <NewYearResult state={state} studentCount={studentIds.size} />
      ) : step === "settings" ? (
        <NewYearSettingsStep
          source={source}
          academicYear={academicYear}
          years={years}
          onYear={setAcademicYear}
          options={options}
          onOption={(key, value) => setOptions((current) => ({ ...current, [key]: value }))}
          preview={preview.data ?? null}
          previewLoading={preview.isLoading}
          previewFailed={preview.isError}
          onRetryPreview={() => void preview.refetch()}
          assistantIds={assistantIds}
          onToggleAssistant={(id) => setChosenAssistants(toggled(assistantIds, id))}
        />
      ) : loading ? (
        <SkeletonRows />
      ) : failed ? (
        <FormError message={t("newYear.loadFailed")} />
      ) : (
        <NewYearStudentsStep
          sheets={sheets.data ?? []}
          students={students}
          unlinkedRows={unlinkedRows}
          picked={studentIds}
          onPick={setStudentIds}
          columns={columnIds}
          onColumns={setColumnIds}
          canCarryPoints={options.copyScoreSheet}
        />
      )}
    </BaseModal>
  );
}
