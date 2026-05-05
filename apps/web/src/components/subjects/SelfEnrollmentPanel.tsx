import { useState } from "react";
import type { Subject } from "../../models/subjects/Subject";
import { useBrowsableSubjects, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll } from "../../hooks/subjects/useSubjectQueries";

export function SelfEnrollmentPanel() {
  const { data: browsable = [], isLoading: loadingBrowsable } = useBrowsableSubjects();
  const { data: enrolled = [], isLoading: loadingEnrolled } = useEnrolledSubjects();
  const selfEnroll = useSelfEnroll();
  const selfUnenroll = useSelfUnenroll();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const enrolledIds = new Set(enrolled.map((s) => s.id));
  const selfEnrollable = enrolled.filter((s) => s.allowSelfEnrollment);
  const hasAnything = browsable.length > 0 || selfEnrollable.length > 0;

  if (!loadingBrowsable && !loadingEnrolled && !hasAnything) return null;

  const handleEnroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try {
      await selfEnroll.mutateAsync(subject.id);
    } finally {
      setPendingId(null);
    }
  };

  const handleUnenroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try {
      await selfUnenroll.mutateAsync(subject.id);
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
      <div className="flex items-center gap-2 mb-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-600 shrink-0">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
        </svg>
        <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Upis na predmete</h2>
      </div>

      {(loadingBrowsable || loadingEnrolled) ? (
        <div className="flex gap-3 flex-wrap">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-14 w-48 rounded-xl" style={{ animationDelay: `${i * 60}ms` }} />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {browsable.map((subject) => (
            <SubjectEnrollCard
              key={subject.id}
              subject={subject}
              enrolled={enrolledIds.has(subject.id)}
              loading={pendingId === subject.id}
              onEnroll={() => handleEnroll(subject)}
              onUnenroll={() => handleUnenroll(subject)}
            />
          ))}
          {selfEnrollable
            .filter((s) => !browsable.find((b) => b.id === s.id))
            .map((subject) => (
              <SubjectEnrollCard
                key={subject.id}
                subject={subject}
                enrolled
                loading={pendingId === subject.id}
                onEnroll={() => handleEnroll(subject)}
                onUnenroll={() => handleUnenroll(subject)}
              />
            ))}
        </div>
      )}
    </div>
  );
}

function SubjectEnrollCard({ subject, enrolled, loading, onEnroll, onUnenroll }: {
  subject: Subject;
  enrolled: boolean;
  loading: boolean;
  onEnroll: () => void;
  onUnenroll: () => void;
}) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
      enrolled ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-white hover:border-primary-200"
    }`}>
      <div className="min-w-0">
        <p className="text-xs font-mono text-primary-700 bg-primary-50 px-1.5 py-0.5 rounded inline-block mb-0.5">
          {subject.code}
        </p>
        <p className="text-sm font-medium text-gray-800 truncate max-w-44">{subject.name}</p>
        {subject.academicYear && (
          <p className="text-xs text-gray-400">{subject.academicYear}</p>
        )}
      </div>
      <button
        onClick={enrolled ? onUnenroll : onEnroll}
        disabled={loading}
        className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-50 ${
          enrolled
            ? "bg-white border border-red-200 text-red-600 hover:bg-red-50"
            : "bg-primary-600 text-white hover:bg-primary-700"
        }`}
      >
        {loading ? (
          <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
        ) : enrolled ? (
          <>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Ispiši se
          </>
        ) : (
          <>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Upiši se
          </>
        )}
      </button>
    </div>
  );
}
