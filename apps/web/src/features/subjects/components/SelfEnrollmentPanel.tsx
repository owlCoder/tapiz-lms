import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Subject } from "../../../shared/models/Subject";
import { useBrowsableSubjects, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll } from "../hooks/useSubjectQueries";
import { usePlan } from "../../plan/hooks/usePlan";
import { Button } from "@tapizlabs/ui";
import { ArrowRight, Plus, UserPlus, Check } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

const FREE_PLAN_SUBJECT_LIMIT = 2;

type Tab = "dostupni" | "upisani";

export function SelfEnrollmentPanel() {
  const { t } = useTranslation("subjects");
  const { isStarter } = usePlan();
  const { data: browsable = [], isLoading: loadingBrowsable } = useBrowsableSubjects();
  const { data: enrolled = [], isLoading: loadingEnrolled } = useEnrolledSubjects();
  const selfEnroll = useSelfEnroll();
  const selfUnenroll = useSelfUnenroll();
  const atEnrollmentLimit = isStarter && enrolled.length >= FREE_PLAN_SUBJECT_LIMIT;
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("dostupni");

  const selfEnrollable = enrolled.filter((s) => s.allowSelfEnrollment);
  const unenrollableOnly = selfEnrollable.filter((s) => !browsable.find((b) => b.id === s.id));
  const hasAnything = browsable.length > 0 || selfEnrollable.length > 0;

  if (!loadingBrowsable && !loadingEnrolled && !hasAnything) return null;

  const handleEnroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try { await selfEnroll.mutateAsync(subject.id); }
    finally { setPendingId(null); }
  };

  const handleUnenroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try { await selfUnenroll.mutateAsync(subject.id); }
    finally { setPendingId(null); }
  };

  const isLoading = loadingBrowsable || loadingEnrolled;
  const activeList = activeTab === "dostupni" ? browsable : unenrollableOnly;

  return (
    <div className="rounded-lg border border-border bg-ink-200" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <UserPlus size={14} className="text-primary-300 shrink-0" />
        <h2 className="text-[11px] font-semibold text-txt-2">
          {t("selfEnrollment.title")}
        </h2>
      </div>

      <div className="p-4 space-y-3">
        {/* Tabs */}
        <SegmentedTabs
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            {
              id: "dostupni",
              label: t("selfEnrollment.tabAvailable"),
              icon: <Plus size={12} />,
              badge: !isLoading ? browsable.length : undefined,
            },
            {
              id: "upisani",
              label: t("selfEnrollment.tabEnrolled"),
              icon: <Check size={12} />,
              badge: !isLoading ? unenrollableOnly.length : undefined,
            },
          ]}
        />

        {/* Content */}
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-14 rounded-xl" style={{ animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <EmptyState message={activeTab === "dostupni" ? t("selfEnrollment.emptyAvailable") : t("selfEnrollment.emptyEnrolled")} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {activeList.map((subject, i) => (
              <SubjectEnrollCard
                key={subject.id}
                subject={subject}
                enrolled={activeTab === "upisani"}
                loading={pendingId === subject.id}
                delay={i * 40}
                disableEnroll={atEnrollmentLimit}
                onEnroll={() => handleEnroll(subject)}
                onUnenroll={() => handleUnenroll(subject)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SubjectEnrollCard({ subject, enrolled, loading, delay, disableEnroll, onEnroll, onUnenroll }: {
  subject: Subject;
  enrolled: boolean;
  loading: boolean;
  delay: number;
  disableEnroll: boolean;
  onEnroll: () => void;
  onUnenroll: () => void;
}) {
  const { t } = useTranslation("subjects");
  return (
    <div
      className="rounded-lg flex items-center justify-between gap-3 border border-border bg-ink-200 px-3 py-3 transition-colors hover:border-primary-300/30 hover:bg-primary-300/8"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-txt-1 truncate leading-snug">{subject.name}</p>
        <span className="text-[11px] text-txt-4">{subject.code} · {subject.academicYear}</span>
      </div>

      <Button
        variant={enrolled ? "warning" : "primary"}
        size="xs"
        loading={loading}
        disabled={!enrolled && disableEnroll}
        icon={enrolled ? <ArrowRight size={14} /> : <Plus size={14} />}
        onClick={enrolled ? onUnenroll : onEnroll}
        className="shrink-0"
      >
        {enrolled ? t("selfEnrollment.unenroll") : t("selfEnrollment.enroll")}
      </Button>
    </div>
  );
}


