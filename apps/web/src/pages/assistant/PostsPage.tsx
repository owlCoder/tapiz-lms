import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { PostList } from "../../components/posts/PostList";
import { SkeletonPageHeader } from "../../components/ui/skeleton/PageSkeletons";
import * as Icon from "../../components/icons";
import { qk } from "../../hooks/queryKeys";
import apiClient from "../../services/apiClient";
import type { Subject } from "../../models/subjects/Subject";

export default function PostsPage() {
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: qk.subjectsMy(),
    queryFn: () => apiClient.get<Subject[]>("/subjects/my").then(r => r.data),
  });

  const activeSubjects = subjects.filter(s => s.isActive !== false);
  const selectedSubject = activeSubjects.find(s => s.id === selectedSubjectId) ?? null;

  return (
    <Layout wide>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            title="Objave"
            subtitle={`${activeSubjects.length} ${activeSubjects.length === 1 ? "predmet" : "predmeta"}`}
            icon={<Icon.FileText size={20} />}
          />
        )}

        {/* Subject selector */}
        {!isLoading && activeSubjects.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              Izaberite predmet
            </p>
            <div className="flex flex-wrap gap-2">
              {activeSubjects.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(s.id)}
                  className="flex flex-col items-start px-3 py-2 text-left transition-colors"
                  style={{
                    background: selectedSubjectId === s.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-300)",
                    border: selectedSubjectId === s.id ? "1px solid var(--color-primary-300)" : "1px solid var(--color-border-hi)",
                  }}
                >
                  <span className="text-xs font-medium" style={{ color: selectedSubjectId === s.id ? "var(--color-primary-300)" : "var(--color-txt-2)" }}>
                    {s.name}
                  </span>
                  <span className="text-[10px] mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                    {s.academicYear}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!isLoading && activeSubjects.length === 0 && (
          <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.Book size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
              Nemate aktivnih predmeta.
            </p>
          </div>
        )}

        {selectedSubjectId != null && selectedSubject && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                {selectedSubject.name}
              </span>
              <span className="text-xs px-2 py-0.5 font-mono" style={{ color: "var(--color-txt-4)", background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
                {selectedSubject.academicYear}
              </span>
            </div>
            <div className="mt-2">
              <PostList subjectId={selectedSubjectId} isAssistant />
            </div>
          </div>
        )}

        {selectedSubjectId == null && activeSubjects.length > 0 && !isLoading && (
          <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
              Izaberite predmet da biste videli objave.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
