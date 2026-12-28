import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { subjectService } from "@stative/sdk/subjects";
import { BaseModal, Button, Checkbox, EmptyState, FormError, InfoBanner, Link2, X } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useApiError } from "../../../shared/hooks/useApiError";
import type { Course } from "../../../shared/models/courses";
import type { Subject } from "../../../shared/models/Subject";
import { qk } from "../../../shared/queryKeys";
import { linkCandidates, repeatsYear } from "../models/linkYears";
import { toggled } from "../models/toggled";

interface LinkYearsDialogProps {
  course: Course<Subject>;
  courses: Course<Subject>[];
  onClose: () => void;
  onLinked: () => void;
}

/**
 * Joins entries that are the same course under another code, by giving their years the code and
 * study programme of this one. Students, points and attendance stay where they are.
 */
export function LinkYearsDialog({ course, courses, onClose, onLinked }: LinkYearsDialogProps) {
  const { t } = useNamespace("subjects");
  const queryClient = useQueryClient();
  const { resolveApiError } = useApiError();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { code, smer } = course.latest;
  const candidates = linkCandidates(course, courses);
  const chosen = candidates.filter((item) => picked.has(item.course.key)).map((item) => item.course);
  const moved = chosen.flatMap((item) => item.years);

  const link = async () => {
    setSaving(true);
    setError("");
    try {
      // One at a time: a refused year stops the rest, and the ones before it stay joined.
      for (const year of moved) await subjectService.update(year.id, { code, smer });
      onLinked();
    } catch (failure) {
      setError(resolveApiError(failure, t("link.failed")));
    } finally {
      setSaving(false);
      void queryClient.invalidateQueries({ queryKey: qk.subjects() });
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={saving ? () => {} : onClose}
      size="xl"
      icon={<Link2 size={18} />}
      title={t("link.title")}
      subtitle={[course.latest.name, code, smer].filter(Boolean).join(" · ")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("form.cancel")}</Button>
          <Button variant="primary" icon={<Link2 size={15} />} loading={saving} disabled={moved.length === 0} onClick={() => void link()}>{t("link.confirm")}</Button>
        </>
      )}
    >
      <div className="space-y-3">
        <p className="text-sm text-txt-2">{t("link.hint")}</p>
        {candidates.length === 0 ? (
          <EmptyState surface={false} size="compact" icon={<Link2 />} title={t("link.empty")} description={t("link.emptyHint")} />
        ) : (
          <ul className="max-h-[32dvh] overflow-auto rounded-xl border border-border">
            {candidates.map(({ course: other, sameName }) => {
              const checked = picked.has(other.key);
              const clash = !checked && repeatsYear(other, [course, ...chosen]);
              return (
                <li key={other.key} className="flex items-center gap-3 border-t border-border px-3 py-2.5 first:border-t-0">
                  <Checkbox checked={checked} disabled={clash} onChange={() => setPicked(toggled(picked, other.key))} aria-label={`${other.latest.name} ${other.latest.code}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-txt-1">{other.latest.name}</p>
                    <p className="truncate text-xs text-txt-3">{[other.latest.code, other.latest.smer, other.years.map((year) => year.academicYear).join(", ")].filter(Boolean).join(" · ")}</p>
                    {clash && <p className="text-xs text-txt-3">{t("link.clash")}</p>}
                  </div>
                  {sameName && <span className="shrink-0 rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold text-txt-2">{t("link.sameName")}</span>}
                </li>
              );
            })}
          </ul>
        )}
        {moved.length > 0 && (
          <>
            <div className="rounded-xl bg-(--tapiz-bg-surface-muted) px-4 py-3">
              <p className="text-xs font-semibold text-txt-3">{t("link.changes")}</p>
              <ul className="mt-1.5 space-y-1">
                {moved.map((year) => (
                  <li key={year.id} className="text-sm text-txt-1">
                    <span className="font-semibold tabular-nums">{year.academicYear}</span>
                    {`: ${[year.code, year.smer].filter(Boolean).join(" · ")} → ${[code, smer].filter(Boolean).join(" · ")}`}
                  </li>
                ))}
              </ul>
            </div>
            <InfoBanner text={t("link.safe")} />
          </>
        )}
        <FormError message={error} />
      </div>
    </BaseModal>
  );
}
