import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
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

  const sections = wm.sections;
  // Stale entries for removed subjects/years are harmless: expansion is only
  // consulted for currently visible entries, so no pruning effect is needed.
  const sectionsByYear = useMemo(() => {
    const map = new Map<string, typeof sections>();
    sections.forEach((section) => {
      const year = section.subject.academicYear || t("workspace.ungroupedYear");
      const arr = map.get(year) ?? [];
      arr.push(section);
      map.set(year, arr);
    });
    return Array.from(map.entries()).map(([year, entries]) => ({ year, entries }));
  }, [t, sections]);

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
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <DocumentsTabs active={wm.tab} sharedBadge={sharedBadge} onChange={wm.setTab} />
      </div>

      <div className="flex min-h-0 flex-1 gap-4">
        <aside className="relative flex min-h-0 w-72 shrink-0 flex-col overflow-hidden rounded-3xl border border-border/55 bg-ink-300/70 shadow-sm 2xl:w-84">
          <Icon.Folder size={108} className="pointer-events-none absolute -right-8 -top-7 rotate-6 text-primary-300 opacity-[0.035]" />
          <div className="relative border-b border-border/45 px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-txt-4">{t("workspace.subjectsLabel")}</p>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
            {wm.isLoading && wm.sections.length === 0 ? (
              <div className="flex flex-col gap-2 px-2 py-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2 px-2 py-1.5">
                    <Skeleton className="h-4 w-4 rounded-md" />
                    <Skeleton className={`h-3 ${i % 3 === 0 ? "w-3/5" : i % 3 === 1 ? "w-4/5" : "w-2/4"}`} />
                  </div>
                ))}
              </div>
            ) : wm.sections.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-4 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary-300/15 bg-tint-lavender text-primary-300">
                  <Icon.FileText size={18} />
                </span>
                <p className="text-xs text-txt-4">{t("tree.empty")}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {sectionsByYear.map(({ year, entries }) => (
                  <div key={year} className="flex flex-col overflow-hidden rounded-2xl border border-border/35 bg-ink-200/30 p-1">
                    <button
                      type="button"
                      onClick={() => toggleYear(year)}
                      className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-ink-200/80"
                    >
                      <span className="text-txt-4">
                        {expandedYears.has(year) ? <Icon.ChevronDown size={14} /> : <Icon.ChevronRight size={14} />}
                      </span>
                      <span className="shrink-0 text-primary-300">
                        <SubjectFolderIcon open={expandedYears.has(year)} />
                      </span>
                      <span className="text-xs font-semibold text-txt-2">
                        {year}
                      </span>
                    </button>
                    {expandedYears.has(year) && (
                      <div className="flex flex-col pl-2">
                        {entries.map(({ subject, bucket }) => {
                const hasItems = bucket.folders.length > 0 || bucket.documents.length > 0;
                const isExpanded = expandedSubjects.has(subject.id);
                return (
                  <div key={subject.id} className="overflow-hidden border-t border-border/35 first:border-t-0">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleSubject(subject.id)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggleSubject(subject.id)}
                      className="w-full cursor-pointer rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-ink-200/80"
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0 text-txt-4">
                          {isExpanded ? <Icon.ChevronDown size={15} /> : <Icon.ChevronRight size={15} />}
                        </span>
                        <span className="mt-0.5 shrink-0 text-primary-300">
                          <SubjectFolderIcon open={isExpanded} />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-semibold text-txt-1">
                            {subject.name}
                          </div>
                        </div>
                        {wm.tab === "mine" && (
                          <div className="flex items-center gap-1 pr-1" onClick={(event) => event.stopPropagation()}>
                            <button
                              type="button"
                              title={t("actions.newDocument")}
                              onClick={() => wm.createDocument(subject.id, null)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-txt-4 transition-colors hover:bg-primary-300/10 hover:text-primary-300"
                            >
                              <AddDocumentIcon />
                            </button>
                            <button
                              type="button"
                              title={t("actions.newFolder")}
                              onClick={() => wm.createFolder(subject.id, null)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-txt-4 transition-colors hover:bg-primary-300/10 hover:text-primary-300"
                            >
                              <AddFolderIcon />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pb-2">
                        <div className="px-1.5">
                          {hasItems ? (
                            <DocumentTree
                              bucket={bucket}
                              selectedId={wm.selectedId}
                              ownerActions={wm.tab === "mine"}
                              actions={wm.getActions(subject.id)}
                              storageKey={`tapiz-doc-tree-${wm.tab}-${subject.id}`}
                            />
                          ) : (
                            <p className="px-8 py-2 text-xs text-txt-4">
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

        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          {wm.selectedId ? (
            <DocumentEditor key={wm.selectedId} documentId={wm.selectedId} />
          ) : (
            <div className="relative flex flex-1 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border border-border/55 bg-ink-300/45 px-6 py-12 text-center shadow-sm">
              <Icon.FileText size={190} className="pointer-events-none absolute -bottom-16 -right-10 rotate-12 text-primary-300 opacity-[0.035]" />
              <span className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300 shadow-sm">
                <Icon.FileText size={22} />
              </span>
              <p className="text-base font-semibold text-txt-1">{t("emptySelection")}</p>
              <p className="mt-1 max-w-sm text-sm leading-6 text-txt-3">{t("emptySelectionHint")}</p>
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
