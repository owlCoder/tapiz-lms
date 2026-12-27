import { Button, Check, Plus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";

interface SubjectJoinRowProps {
  subject: Subject;
  enrolled: boolean;
  loading: boolean;
  onToggle: () => void;
}

/** A subject a student may join on their own, or leave once joined. */
export function SubjectJoinRow({ subject, enrolled, loading, onToggle }: SubjectJoinRowProps) {
  const { t } = useNamespace("subjects");

  return (
    <li className="flex min-h-14 items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5">
      {enrolled && <Check size={16} className="shrink-0 text-good" aria-label={t("selfEnrollment.tabEnrolled")} />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-txt-1">{subject.name}</p>
        <p className="text-xs text-txt-3">{subject.code} · {subject.academicYear}</p>
      </div>
      <Button variant={enrolled ? "ghost" : "primary"} size="sm" loading={loading} icon={enrolled ? <X size={14} /> : <Plus size={14} />} onClick={onToggle}>
        {t(enrolled ? "selfEnrollment.unenroll" : "selfEnrollment.enroll")}
      </Button>
    </li>
  );
}
