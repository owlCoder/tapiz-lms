import { useMemo, useState } from "react";
import { EmptyState, FormError, Users } from "@tapizlabs/ui";
import type { CoursePreviewQuery, CoursePreviewTargetType } from "@tapizlabs/sdk/course-preview";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useCoursePreview, useCoursePreviewViewers } from "../hooks/useCoursePreview";
import { CoursePreviewControls } from "./CoursePreviewControls";
import { CoursePreviewList } from "./CoursePreviewList";

function localDateTimeValue(date = new Date()): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/** The subject as one student, group or study direction sees it on a chosen day. */
export function CoursePreviewPanel({ subjectId, subjectName }: { subjectId: number; subjectName: string }) {
  const { t } = useNamespace("coursePreview");
  const viewers = useCoursePreviewViewers(subjectId);
  const [target, setTarget] = useState<CoursePreviewTargetType>("student");
  const [targetValues, setTargetValues] = useState<Record<CoursePreviewTargetType, string>>({ student: "", group: "", direction: "" });
  const [asOf, setAsOf] = useState(localDateTimeValue);

  const options = viewers.data;
  const subjectDirection = options?.directions[0] ?? null;
  const targetValue = targetValues[target]
    || (target === "student" ? String(options?.students[0]?.id ?? "")
      : target === "group" ? String(options?.groups[0] ?? "")
        : options?.directions[0]?.value ?? "");

  const query = useMemo<CoursePreviewQuery | null>(() => {
    if (!targetValue || !asOf) return null;
    const parsed = new Date(asOf);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      asOf: parsed.toISOString(),
      target,
      ...(target === "student" ? { studentId: Number(targetValue) } : {}),
      ...(target === "group" ? {
        group: Number(targetValue),
        ...(subjectDirection ? { direction: subjectDirection.value } : {}),
      } : {}),
      ...(target === "direction" ? { direction: targetValue } : {}),
    };
  }, [asOf, subjectDirection, target, targetValue]);
  const preview = useCoursePreview(subjectId, query);
  const header = <ScreenTitle title={t("page.title")} subtitle={`${subjectName} · ${t("results.readOnly")}`} />;

  if (viewers.isLoading) return <>{header}<PageLoadingState /></>;
  if (!options || options.students.length === 0) {
    return (
      <>
        {header}
        <EmptyState size="large" icon={<Users />} title={t("empty.noStudents")} description={t("empty.noStudentsHint")} />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="space-y-3">
        <CoursePreviewControls
          viewers={options}
          target={target}
          targetValue={targetValue}
          asOf={asOf}
          onTargetChange={setTarget}
          onTargetValueChange={(value) => setTargetValues((current) => ({ ...current, [target]: value }))}
          onAsOfChange={setAsOf}
        />
        <div className="min-w-0 space-y-4">
          {preview.isLoading && <PageLoadingState size="compact" />}
          {preview.isError && <FormError message={t("error")} />}
          {preview.data && (
            <CoursePreviewList
              items={preview.data.items}
              context={t("results.context", { target: preview.data.target.label, count: preview.data.target.studentCount })}
            />
          )}
        </div>
      </div>
    </>
  );
}
