import { CalendarMonth, GraduationCap, Input, Select, SlidersHorizontal, User, Users } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CoursePreviewTargetType, CoursePreviewViewerOptions } from "@tapizlabs/sdk/course-preview";
import { StudentSearchSelect } from "./StudentSearchSelect";

interface CoursePreviewControlsProps {
  viewers: CoursePreviewViewerOptions;
  target: CoursePreviewTargetType;
  targetValue: string;
  asOf: string;
  onTargetChange: (target: CoursePreviewTargetType) => void;
  onTargetValueChange: (value: string) => void;
  onAsOfChange: (value: string) => void;
}

export function CoursePreviewControls({ viewers, target, targetValue, asOf, onTargetChange, onTargetValueChange, onAsOfChange }: CoursePreviewControlsProps) {
  const { t } = useTranslation("coursePreview");
  const subjectDirection = viewers.directions[0] ?? null;
  const targetCards = [
    { id: "student" as const, icon: User, count: viewers.students.length },
    { id: "group" as const, icon: Users, count: viewers.groups.length },
    { id: "direction" as const, icon: GraduationCap, count: viewers.directions.length },
  ];

  return (
    <section className="relative overflow-visible rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm sm:p-6">
      <div aria-hidden className="absolute right-0 top-0 h-32 w-48 rounded-bl-full bg-primary-300/5" />
      <div className="relative flex items-start gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/10 text-primary-300"><SlidersHorizontal size={19} /></div><div><h2 className="text-sm font-semibold text-txt-1">{t("controls.title")}</h2><p className="mt-1 text-xs text-txt-4">{t("controls.description")}</p></div></div>

      <div className="relative mt-5 grid gap-3 sm:grid-cols-3">
        {targetCards.map(({ id, icon: Icon, count }) => <button key={id} type="button" onClick={() => onTargetChange(id)} className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition duration-200 ${target === id ? "border-primary-300/50 bg-primary-300/10 shadow-sm" : "border-border/60 bg-ink-100/45 hover:-translate-y-0.5 hover:border-primary-300/25"}`}><span className={`grid size-9 place-items-center rounded-lg ${target === id ? "bg-primary-300 text-white" : "bg-ink-300 text-txt-3 group-hover:text-primary-300"}`}><Icon size={16} /></span><span className="min-w-0"><span className="block text-xs-plus font-semibold text-txt-1">{t(`target.${id}`)}</span><span className="text-2xs text-txt-4">{t("controls.availableCount", { count })}</span></span></button>)}
      </div>

      <div className="relative mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,.45fr)]">
        <label className="space-y-1.5"><span className="text-xs font-semibold text-txt-3">{t(`controls.${target}`)}</span>
          {target === "student" ? <StudentSearchSelect students={viewers.students} value={targetValue} onChange={onTargetValueChange} placeholder={t("controls.studentSearch")} /> : (
            <>
              <Select value={targetValue} onChange={(event) => onTargetValueChange(event.target.value)} className="w-full">
                {target === "group" && viewers.groups.map((group) => <option key={group} value={group}>{t("target.groupLabel", { group })}</option>)}
                {target === "direction" && viewers.directions.map((direction) => <option key={direction.value} value={direction.value}>{direction.label}</option>)}
              </Select>
              {target === "group" && subjectDirection ? (
                <span className="mt-2 flex items-center gap-2 rounded-lg border border-primary-300/15 bg-primary-300/6 px-3 py-2 text-2xs text-txt-3">
                  <GraduationCap size={13} className="shrink-0 text-primary-300" />
                  {t("controls.automaticDirection", { direction: subjectDirection.label })}
                </span>
              ) : null}
            </>
          )}
        </label>
        <label className="space-y-1.5"><span className="flex items-center gap-1.5 text-xs font-semibold text-txt-3"><CalendarMonth size={13} />{t("controls.asOf")}</span><Input type="datetime-local" value={asOf} onChange={(event) => onAsOfChange(event.target.value)} /></label>
      </div>
    </section>
  );
}
