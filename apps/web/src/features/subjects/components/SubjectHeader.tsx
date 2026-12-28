import { ArrowLeft, Button, CheckCircle, CopyPlus, Edit, GitCompare, Link2, Package } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { YearChips } from "../../../shared/components/ui/YearChips";
import type { Subject } from "../../../shared/models/Subject";
import { subjectFacts } from "../models/subjectFacts";
import { SelfEnrollRow } from "./SelfEnrollRow";

export interface SubjectHeaderProps {
  subject: Subject;
  /** Every year of the course, newest first. */
  years: Subject[];
  onSelectYear: (subjectId: number) => void;
  onNewYear: () => void;
  onReview: () => void;
  onLink: () => void;
  onBack: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onActivate: () => void;
  onToggleSelfEnrollment: (enabled: boolean) => void;
}

/** The chosen subject: what it is, its rules and what can be done with it. */
export function SubjectHeader({ subject, years, onSelectYear, onNewYear, onReview, onLink, onBack, onEdit, onArchive, onActivate, onToggleSelfEnrollment }: SubjectHeaderProps) {
  const { t } = useNamespace("subjects");
  const hasEarlier = years.some((year) => year.academicYear < subject.academicYear);

  return (
    <section className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <div className="p-4">
        <button type="button" onClick={onBack} className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-txt-3 hover:text-txt-1 lg:hidden">
          <ArrowLeft size={14} />
          {t("detailPanel.back")}
        </button>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="text-lg font-semibold leading-6 text-txt-1">{subject.name}</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {/* The year has its own row below. */}
              {subjectFacts(subject, t).filter((fact) => fact !== subject.academicYear).map((fact) => (
                <li key={fact} className="rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold text-txt-2">{fact}</li>
              ))}
            </ul>
          </div>
          {subject.isActive ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon={<Edit size={15} />} onClick={onEdit}>{t("card.edit")}</Button>
              <Button size="sm" variant="ghost" icon={<Package size={15} />} onClick={onArchive}>{t("card.archive")}</Button>
            </div>
          ) : (
            <Button size="sm" variant="primary" icon={<CheckCircle size={15} />} onClick={onActivate}>{t("detailPanel.activateBtn")}</Button>
          )}
        </div>
        {!subject.isActive && <p className="mt-3 text-sm text-txt-3">{t("detailPanel.inactiveMsg")}</p>}
      </div>
      {/* The years of the course and what can be done between them. */}
      <div data-help="years" className="flex flex-col gap-3 border-t border-(--tapiz-card-border) p-4 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-xs font-semibold text-txt-3">{t("years.label")}</p>
          <YearChips years={years} selectedId={subject.id} onSelect={onSelectYear} />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap max-sm:[&>button:last-child]:col-span-2">
          {hasEarlier && <Button size="sm" variant="ghost" icon={<GitCompare size={15} />} onClick={onReview}>{t("years.review")}</Button>}
          {subject.isActive && <Button size="sm" variant="ghost" icon={<Link2 size={15} />} onClick={onLink}>{t("years.link")}</Button>}
          {subject.isActive && <Button size="sm" variant="secondary" icon={<CopyPlus size={15} />} onClick={onNewYear}>{t("years.new")}</Button>}
        </div>
      </div>
      {subject.isActive && <SelfEnrollRow subject={subject} onToggle={onToggleSelfEnrollment} />}
    </section>
  );
}
