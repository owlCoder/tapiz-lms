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

export default function StudentPostsPage() {
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: qk.subjectsEnrolled(),
    queryFn: () => apiClient.get<Subject[]>("/subjects/enrolled").then(r => r.data),
  });

  return (
    <Layout>
      <div className="flex flex-col gap-6 px-4 py-6 max-w-5xl mx-auto w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            title="Objave"
            subtitle={`${subjects.length} ${subjects.length === 1 ? "predmet" : "predmeta"}`}
            icon={<Icon.FileText size={20} />}
          />
        )}

        {/* Subject selector */}
        {!isLoading && subjects.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              Izaberite predmet
            </p>
            <div className="flex flex-wrap gap-2">
              {subjects.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(s.id)}
                  className="px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    background: selectedSubjectId === s.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-300)",
                    border: selectedSubjectId === s.id ? "1px solid var(--color-primary-300)" : "1px solid var(--color-border-hi)",
                    color: selectedSubjectId === s.id ? "var(--color-primary-300)" : "var(--color-txt-2)",
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isLoading && subjects.length === 0 && (
          <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.Book size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
              Niste upisani ni na jedan predmet.
            </p>
          </div>
        )}

        {selectedSubjectId != null && (
          <PostList subjectId={selectedSubjectId} isAssistant={false} />
        )}

        {selectedSubjectId == null && subjects.length > 0 && !isLoading && (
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
