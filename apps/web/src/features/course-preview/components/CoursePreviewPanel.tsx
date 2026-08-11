import { useMemo, useState } from "react";
import { EmptyState, Eye, Surface } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CoursePreviewQuery, CoursePreviewTargetType } from "@tapizlabs/sdk/course-preview";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { CoursePreviewControls } from "./CoursePreviewControls";
import { CoursePreviewList } from "./CoursePreviewList";
import { CoursePreviewSummary } from "./CoursePreviewSummary";
import { useCoursePreview, useCoursePreviewViewers } from "../hooks/useCoursePreview";

function localDateTimeValue(date = new Date()): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function CoursePreviewPanel({ subjectId }: { subjectId: number }) {
  const { t } = useTranslation("coursePreview");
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

  if (viewers.isLoading) return <PageLoadingState />;
  if (!options || options.students.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState glyph="knowledge" icon={<Eye size={24} />} message={t("empty.noStudents")} />
      </Surface>
    );
  }

  return (
    <div className="space-y-5">
      <CoursePreviewControls
        viewers={options}
        target={target}
        targetValue={targetValue}
        asOf={asOf}
        onTargetChange={setTarget}
        onTargetValueChange={(value) => setTargetValues((current) => ({ ...current, [target]: value }))}
        onAsOfChange={setAsOf}
      />
      {preview.isLoading ? <PageLoadingState size="compact" /> : null}
      {preview.isError ? (
        <Surface radius="xl" className="border border-danger-300/30 text-sm text-danger-300">{t("error")}</Surface>
      ) : null}
      {preview.data ? (
        <>
          <div className="flex flex-col gap-2 rounded-xl border border-signal-400/20 bg-signal-400/6 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs-plus font-medium text-txt-2">{t("results.context", { target: preview.data.target.label, count: preview.data.target.studentCount })}</p><span className="w-fit rounded-full bg-signal-400/12 px-2.5 py-1 text-2xs font-semibold text-signal-400">{t("results.readOnly")}</span></div>
          <CoursePreviewSummary result={preview.data} />
          <CoursePreviewList items={preview.data.items} />
        </>
      ) : null}
    </div>
  );
}
