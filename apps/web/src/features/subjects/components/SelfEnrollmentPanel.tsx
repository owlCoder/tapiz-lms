import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Subject } from "../../../shared/models/Subject";
import { useBrowsableSubjects, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll } from "../hooks/useSubjectQueries";
import { usePlan } from "../../plan/hooks/usePlan";
import { Button } from "../../../shared/components/ui/forms/Button";
import { ArrowRight, Plus } from "../../../shared/components/icons";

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
    <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-600 shrink-0">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
        </svg>
        <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Upis na predmete</h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-3">
        <button
          onClick={() => setActiveTab("dostupni")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === "dostupni"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={activeTab === "dostupni" ? "text-primary-600" : "text-gray-400"}>
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>{t("selfEnrollment.tabAvailable")}</span>
          {!isLoading && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
              activeTab === "dostupni" ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-500"
            }`}>{browsable.length}</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("upisani")}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === "upisani"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={activeTab === "upisani" ? "text-emerald-600" : "text-gray-400"}>
            <polyline points="20 6 9 17 4 12"/>
          </svg>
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
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
            {activeTab === "dostupni" ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            )}
          </div>
          <p className="text-sm text-gray-500">
            {activeTab === "dostupni" ? t("selfEnrollment.emptyAvailable") : t("selfEnrollment.emptyEnrolled")}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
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
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 bg-primary-50/3 hover:border-primary-200 transition-all"
      style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${delay}ms` }}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-primary-50">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-700">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800 truncate">{subject.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-mono text-primary-700">{subject.academicYear}</span>
        </div>
      </div>

      <Button
        variant={enrolled ? "warning" : "primary"}
        size="xs"
        loading={loading}
        disabled={!enrolled && disableEnroll}
        icon={enrolled ? <ArrowRight size={14} /> : <Plus size={14} />}
        onClick={enrolled ? onUnenroll : onEnroll}
        className="py-1.5 px-3"
      >
        {enrolled ? t("selfEnrollment.unenroll") : t("selfEnrollment.enroll")}
      </Button>
    </div>
  );
}
