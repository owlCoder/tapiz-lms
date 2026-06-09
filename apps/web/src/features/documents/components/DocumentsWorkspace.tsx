import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { useSharedUnseenCount } from "../hooks/useSharedBadge";
import { DocumentsTabs } from "./DocumentsTabs";
import { DocumentTree } from "./DocumentTree";
import { DocumentEditor } from "./DocumentEditor";
import { ShareDialog } from "./ShareDialog";
import { DocumentDeleteDialog, DocumentNameDialog } from "./DocumentActionDialogs";
import { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";

interface Props {
  subjects: Subject[];
}

function setsEqual<T>(left: Set<T>, right: Set<T>) {
  if (left.size !== right.size) return false;
  for (const value of left) {
    if (!right.has(value)) return false;
  }
  return true;
}

// Workspace tree glyphs mirror the @tapizlabs/ui lucide style (24-grid, fill none,
// currentColor strokes) so they inherit the surrounding themed text color.
function SubjectFolderIcon({ open = false }: { open?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {open ? (
        <path d="M4 20h13.6a2 2 0 0 0 1.9-1.4L22 11H8.5a2 2 0 0 0-1.9 1.4L4 20V6a2 2 0 0 1 2-2h4l2 2.5h6a2 2 0 0 1 2 2v1.5" />
      ) : (
        <path d="M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4Z" />
      )}
    </svg>
  );
}

function AddDocumentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9Z" />
      <path d="M14 3v5a1 1 0 0 0 1 1h5" />
      <path d="M12 12v5M9.5 14.5h5" />
    </svg>
  );
}

function AddFolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4Z" />
      <path d="M12 11v5M9.5 13.5h5" />
    </svg>
  );
}

/** Two-pane documents workspace: subject-grouped tree on the left, single-page editor on the right. */
export function DocumentsWorkspace({ subjects }: Props) {
  const { t } = useTranslation("documents");
  const { data: sharedBadge = 0 } = useSharedUnseenCount();
  const wm = useDocumentsWorkspaceManager(subjects);
  const [expandedSubjects, setExpandedSubjects] = useState<Set<number>>(new Set());
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());

  const subjectIds = useMemo(() => wm.sections.map(({ subject }) => subject.id), [wm.sections]);
  const sectionsByYear = useMemo(() => {
    const map = new Map<string, typeof wm.sections>();
    wm.sections.forEach((section) => {
      const year = section.subject.academicYear || t("workspace.ungroupedYear");
      const arr = map.get(year) ?? [];
      arr.push(section);
      map.set(year, arr);
    });
    return Array.from(map.entries()).map(([year, entries]) => ({ year, entries }));
  }, [t, wm.sections]);

  useEffect(() => {
    setExpandedSubjects((prev) => {
      const next = subjectIds.length === 0 ? new Set<number>() : new Set([...prev].filter((id) => subjectIds.includes(id)));
      return setsEqual(prev, next) ? prev : next;
    });
  }, [subjectIds]);

  useEffect(() => {
    setExpandedYears((prev) => {
      const validYears = new Set(sectionsByYear.map(({ year }) => year));
      const next = new Set([...prev].filter((year) => validYears.has(year)));
      return setsEqual(prev, next) ? prev : next;
    });
  }, [sectionsByYear]);

  const toggleSubject = (subjectId: number) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
  };

  const toggleYear = (year: string) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <DocumentsTabs active={wm.tab} sharedBadge={sharedBadge} onChange={wm.setTab} />
      </div>

      <div className="flex flex-1 min-h-0 gap-5">
        <aside
          className="w-92 shrink-0 flex flex-col min-h-0 overflow-hidden"
          style={{
            border: "1px solid var(--color-border-hi)",
            background: "linear-gradient(180deg, var(--color-ink-300) 0%, var(--color-ink-200) 100%)",
            boxShadow: "0 18px 40px rgba(0,0,0,0.18)",
          }}
        >
          <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3">
            {wm.isLoading && wm.sections.length === 0 ? (
              <p className="text-xs px-2 py-4" style={{ color: "var(--color-txt-4)" }}>{t("loading")}</p>
            ) : wm.sections.length === 0 ? (
              <p className="text-xs px-2 py-4" style={{ color: "var(--color-txt-4)" }}>{t("tree.empty")}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {sectionsByYear.map(({ year, entries }) => (
                  <div key={year} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => toggleYear(year)}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                    >
                      <span style={{ color: "var(--color-txt-4)" }}>
                        {expandedYears.has(year) ? <Icon.ChevronDown size={14} /> : <Icon.ChevronRight size={14} />}
                      </span>
                      <span className="shrink-0" style={{ color: "var(--color-primary-300)" }}>
                        <SubjectFolderIcon open={expandedYears.has(year)} />
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--color-txt-4)" }}>
                        {year}
                      </span>
                    </button>
                    {expandedYears.has(year) && (
                      <div className="flex flex-col pl-3">
                        {entries.map(({ subject, bucket }) => {
                const hasItems = bucket.folders.length > 0 || bucket.documents.length > 0;
                const isExpanded = expandedSubjects.has(subject.id);
                return (
                  <div
                    key={subject.id}
                    className="overflow-hidden"
                    style={{
                      borderBottom: "1px solid color-mix(in srgb, var(--color-border) 80%, transparent)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubject(subject.id)}
                      className="w-full px-2 py-2 text-left transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0" style={{ color: "var(--color-txt-4)" }}>
                          {isExpanded ? <Icon.ChevronDown size={15} /> : <Icon.ChevronRight size={15} />}
                        </span>
                        <span className="mt-0.5 shrink-0" style={{ color: "var(--color-primary-300)" }}>
                          <SubjectFolderIcon open={isExpanded} />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium truncate" style={{ color: "var(--color-txt-1)" }}>
                            {subject.name}
                          </div>
                        </div>
                        {wm.tab === "mine" && (
                          <div className="flex items-center gap-1 pr-1" onClick={(event) => event.stopPropagation()}>
                            <button
                              type="button"
                              title={t("actions.newDocument")}
                              onClick={() => wm.createDocument(subject.id, null)}
                              className="opacity-80 transition-opacity hover:opacity-100"
                              style={{ color: "var(--color-txt-4)" }}
                            >
                              <AddDocumentIcon />
                            </button>
                            <button
                              type="button"
                              title={t("actions.newFolder")}
                              onClick={() => wm.createFolder(subject.id, null)}
                              className="opacity-80 transition-opacity hover:opacity-100"
                              style={{ color: "var(--color-txt-4)" }}
                            >
                              <AddFolderIcon />
                            </button>
                          </div>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="pb-2">
                        <div className="px-2">
                          {hasItems ? (
                            <DocumentTree
                              bucket={bucket}
                              selectedId={wm.selectedId}
                              ownerActions={wm.tab === "mine"}
                              actions={wm.getActions(subject.id)}
                            />
                          ) : (
                            <p className="text-xs px-8 py-2" style={{ color: "var(--color-txt-4)" }}>
                              {t("workspace.emptySubject")}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        <section className="flex-1 min-h-0 flex flex-col">
          {wm.selectedId ? (
            <DocumentEditor key={wm.selectedId} documentId={wm.selectedId} />
          ) : (
            <div
              className="flex-1 flex items-center justify-center text-sm rounded-sm"
              style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}
            >
              {t("emptySelection")}
            </div>
          )}
        </section>

        {wm.shareTarget && (
          <ShareDialog
            open
            documentId={wm.shareTarget.kind === "document" ? wm.shareTarget.id : undefined}
            subjectId={wm.shareTarget.subjectId}
            ownerAssistantId={wm.shareTarget.ownerAssistantId}
            onClose={() => wm.setShareTarget(null)}
            onShare={wm.submitShare}
            onUnshare={wm.submitUnshare}
          />
        )}

        <DocumentNameDialog
          state={wm.nameDialog}
          busy={wm.dialogBusy}
          onCancel={wm.closeNameDialog}
          onSubmit={wm.submitNameDialog}
        />

        <DocumentDeleteDialog
          state={wm.confirmDialog}
          busy={wm.dialogBusy}
          onCancel={wm.closeConfirmDialog}
          onConfirm={wm.submitConfirmDialog}
        />
      </div>
    </div>
  );
}
