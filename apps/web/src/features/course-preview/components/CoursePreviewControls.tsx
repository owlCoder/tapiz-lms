import { GraduationCap, Select, User, Users } from "@tapizlabs/ui";
import type { CoursePreviewTargetType, CoursePreviewViewerOptions } from "@tapizlabs/sdk/course-preview";
import { useNamespace } from "../../../i18n/useNamespace";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";
import { StudentSearchSelect } from "./StudentSearchSelect";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface CoursePreviewControlsProps {
  viewers: CoursePreviewViewerOptions;
  target: CoursePreviewTargetType;
  targetValue: string;
  asOf: string;
  onTargetChange: (target: CoursePreviewTargetType) => void;
  onTargetValueChange: (value: string) => void;
  onAsOfChange: (value: string) => void;
}

/** Whose eyes the subject is seen through, and on which day. */
export function CoursePreviewControls({ viewers, target, targetValue, asOf, onTargetChange, onTargetValueChange, onAsOfChange }: CoursePreviewControlsProps) {
  const { t } = useNamespace("coursePreview");
  const subjectDirection = viewers.directions[0] ?? null;

  return (
    <section aria-label={t("controls.title")} className="flex flex-wrap items-start gap-4 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow)">
      <div>
        <span className="label">{t("controls.title")}</span>
        <SegmentedTabs
          activeId={target}
          onChange={onTargetChange}
          items={[
            { id: "student", label: t("target.student"), icon: <User size={14} /> },
            { id: "group", label: t("target.group"), icon: <Users size={14} /> },
            { id: "direction", label: t("target.direction"), icon: <GraduationCap size={14} /> },
          ]}
        />
      </div>
      <label className="block min-w-64 flex-1">
        <span className="label">{t(`controls.${target}`)}</span>
        {target === "student" ? (
          <StudentSearchSelect students={viewers.students} value={targetValue} onChange={onTargetValueChange} />
        ) : (
          <Select value={targetValue} onChange={(event) => onTargetValueChange(event.target.value)} className="w-full">
            {target === "group" && viewers.groups.map((group) => <option key={group} value={group}>{t("target.groupLabel", { group })}</option>)}
            {target === "direction" && viewers.directions.map((direction) => <option key={direction.value} value={direction.value}>{direction.label}</option>)}
          </Select>
        )}
        {target === "group" && subjectDirection && (
          <span className="mt-1 block text-xs text-txt-3">{t("controls.automaticDirection", { direction: subjectDirection.label })}</span>
        )}
      </label>
      <label className="block w-full sm:w-64">
        <span className="label">{t("controls.asOf")}</span>
        <DateTimeField className="w-full" value={asOf} onChange={onAsOfChange} />
      </label>
    </section>
  );
}
