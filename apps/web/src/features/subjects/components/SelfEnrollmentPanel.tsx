import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Subject } from "../../../shared/models/Subject";
import { useBrowsableSubjects, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll } from "../hooks/useSubjectQueries";
import { usePlan } from "../../plan/hooks/usePlan";
import { Button } from "../../../shared/components/ui/forms/Button";
import { ArrowRight, Plus, UserPlus, Check } from "../../../shared/components/icons";
import { EmptyState } from "../../../shared/components/shared/EmptyState";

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
    <div className="border border-border bg-ink-200" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <UserPlus size={14} className="text-primary-300 shrink-0" />
        <h2 className="font-mono text-[11px] font-semibold tracking-widest text-txt-2 uppercase">
          {t("selfEnrollment.title")}
        </h2>
      </div>

      <div className="p-4 space-y-3">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("dostupni")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === "dostupni"
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm"
                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <Plus size={12} />
            <span>{t("selfEnrollment.tabAvailable")}</span>
            {!isLoading && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                activeTab === "dostupni" ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-500"
              }`}>{browsable.length}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("upisani")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === "upisani"
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm"
                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <Check size={12} />
            <span>{t("selfEnrollment.tabEnrolled")}</span>
            {!isLoading && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                activeTab === "upisani" ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-500"
              }`}>{unenrollableOnly.length}</span>
            )}
          </button>
        </div>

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
      className="flex items-center justify-between gap-3 border border-border bg-ink-300 px-3 py-3 hover:bg-ink-400 transition-colors"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-txt-1 truncate leading-snug">{subject.name}</p>
        <span className="font-mono text-[10px] text-txt-4">{subject.code} · {subject.academicYear}</span>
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
