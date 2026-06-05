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

function SubjectFolderIcon({ open = false }: { open?: boolean }) {
  return (
    <svg width="17" height="15" viewBox="0 0 17 15" aria-hidden="true">
      <path d="M1.25 3.2H6.4l1.1-1.45h3.1c.93 0 1.65.2 2.15.63.5.43.75 1.04.75 1.8v6.35c0 .64-.2 1.15-.6 1.52-.4.38-.96.56-1.67.56H2.78c-.72 0-1.28-.18-1.68-.56A1.98 1.98 0 0 1 .5 10.53V4.58c0-.47.14-.83.43-1.08.28-.2.72-.3 1.32-.3Z" fill={open ? "#bcd8f5" : "#9fc2ea"} />
      <path d="M1.4 4.35h14.15c.28 0 .42.13.42.38l-.91 6.4c-.07.45-.31.8-.72 1.03-.4.24-.9.35-1.47.35H2.76c-.6 0-1.07-.11-1.41-.35-.34-.23-.51-.58-.51-1.02V4.8c0-.3.06-.45.19-.45Z" fill={open ? "#dcecff" : "#cfe3fb"} stroke="#7ea7d4" strokeWidth=".55" />
      <path d="M2.05 5.15h11.85" stroke="rgba(255,255,255,.8)" strokeWidth=".55" />
    </svg>
  );
}

function AddDocumentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
      <path d="M3 1.25h5.45l2.55 2.5v7.55c0 .95-.45 1.45-1.35 1.45H3c-.9 0-1.35-.5-1.35-1.45V2.7c0-.97.45-1.45 1.35-1.45Z" fill="#f7fbff" stroke="#8eb2d8" strokeWidth=".65" />
      <path d="M8.45 1.25v2.1c0 .4.2.6.58.6h2.02" fill="#dbeafe" stroke="#8eb2d8" strokeWidth=".65" />
      <path d="M6.35 6.2v3.15M4.78 7.78h3.15" stroke="#2f74c0" strokeWidth=".85" strokeLinecap="round" />
    </svg>
  );
}

function AddFolderIcon() {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
      <path d="M1.25 3.1h5.05l1.1-1.35h2.95c.9 0 1.55.18 2 .62.45.43.67 1.02.67 1.75v6.15c0 .62-.2 1.1-.58 1.45-.39.35-.92.53-1.59.53H2.6c-.67 0-1.2-.18-1.58-.53-.38-.35-.57-.83-.57-1.45V4.5c0-.45.14-.8.42-1.04.28-.24.64-.36 1.08-.36Z" fill="#9fc2ea" />
      <path d="M1.3 4.2h13.35c.26 0 .39.12.39.36l-.86 6.18c-.05.43-.28.76-.67.99-.39.22-.86.34-1.39.34H2.96c-.58 0-1.03-.11-1.35-.34-.33-.23-.49-.55-.49-.97V4.63c0-.29.06-.43.18-.43Z" fill="#dcecff" stroke="#7ea7d4" strokeWidth=".55" />
      <path d="M8.4 6.15v2.65M7.08 7.48h2.64" stroke="#2f74c0" strokeWidth=".8" strokeLinecap="round" />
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
          className="w-[23rem] shrink-0 flex flex-col min-h-0 overflow-hidden"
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
                      <span className="shrink-0">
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
                        <span className="mt-0.5 shrink-0">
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
                            >
                              <AddDocumentIcon />
                            </button>
                            <button
                              type="button"
                              title={t("actions.newFolder")}
                              onClick={() => wm.createFolder(subject.id, null)}
                              className="opacity-80 transition-opacity hover:opacity-100"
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
            subjectId={wm.shareTarget.subjectId}
            ownerAssistantId={wm.shareTarget.ownerAssistantId}
            onClose={() => wm.setShareTarget(null)}
            onShare={wm.submitShare}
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
