import { useState } from "react";
import { BaseModal, BookOpen, Button, EmptyState, FormError, Input, Key, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { Subject } from "../../../shared/models/Subject";
import { useBrowsableSubjects, useEnrollByCode, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll } from "../hooks/useSubjectQueries";
import { SubjectJoinRow } from "./SubjectJoinRow";

/** Joining a subject: by its code, or from the list of those open for self-enrolment. */
export function SelfEnrollmentDialog({ onClose }: { onClose: () => void }) {
  const { t } = useNamespace("subjects");
  const { data: browsable = [], isLoading: loadingBrowsable } = useBrowsableSubjects();
  const { data: enrolled = [], isLoading: loadingEnrolled } = useEnrolledSubjects();
  const selfEnroll = useSelfEnroll();
  const selfUnenroll = useSelfUnenroll();
  const enrollByCode = useEnrollByCode();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [code, setCode] = useState("");

  // One list: what can still be joined first, then what was joined this way and can be left.
  const joined = enrolled.filter((s) => s.allowSelfEnrollment && !browsable.some((b) => b.id === s.id));
  const loading = loadingBrowsable || loadingEnrolled;

  const joinByCode = async () => {
    if (!code.trim()) return;
    try {
      await enrollByCode.mutateAsync(code.trim());
      setCode("");
    } catch { /* shown through enrollByCode.isError */ }
  };

  const toggle = async (subject: Subject, isEnrolled: boolean) => {
    setPendingId(subject.id);
    try { await (isEnrolled ? selfUnenroll : selfEnroll).mutateAsync(subject.id); }
    finally { setPendingId(null); }
  };

  return (
    <BaseModal isOpen onClose={onClose} title={t("selfEnrollment.title")} icon={<UserPlus size={18} />}>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-txt-3">{t("selfEnrollment.codeTitle")}</p>
        <div className="flex gap-2">
          <Input
            className="min-w-0 flex-1 font-mono uppercase sm:max-w-56"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => { if (e.key === "Enter") void joinByCode(); }}
            placeholder={t("selfEnrollment.codePlaceholder")}
            aria-label={t("selfEnrollment.codeTitle")}
            maxLength={12}
          />
          <Button variant="primary" icon={<Key size={14} />} loading={enrollByCode.isPending} disabled={!code.trim()} onClick={() => void joinByCode()}>
            {t("selfEnrollment.codeSubmit")}
          </Button>
        </div>
        {enrollByCode.isError && <FormError message={t("selfEnrollment.codeError")} />}
      </div>
      {loading ? (
        <PageLoadingState size="compact" />
      ) : browsable.length === 0 && joined.length === 0 ? (
        <EmptyState surface={false} size="compact" className="mt-4 border-t border-(--tapiz-card-border)" icon={<BookOpen />} title={t("selfEnrollment.emptyAvailable")} description={t("selfEnrollment.emptyAvailableHint")} />
      ) : (
        <ul className="mt-4">
          {browsable.map((subject) => (
            <SubjectJoinRow key={subject.id} subject={subject} enrolled={false} loading={pendingId === subject.id} onToggle={() => void toggle(subject, false)} />
          ))}
          {joined.map((subject) => (
            <SubjectJoinRow key={subject.id} subject={subject} enrolled loading={pendingId === subject.id} onToggle={() => void toggle(subject, true)} />
          ))}
        </ul>
      )}
    </BaseModal>
  );
}
