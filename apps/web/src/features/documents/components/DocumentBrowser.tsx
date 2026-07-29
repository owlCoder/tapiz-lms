import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { FinderBrowser } from "../../../shared/components/browser";
import type { FinderEntry, FinderLevel, FinderLocation } from "../../../shared/components/browser";
import { timeAgo } from "../../../utils/date";
import type { DocumentNodeDto } from "../models/DocumentDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import type { DocumentTreeBucket } from "../models/DocumentTreeDto";
import type { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";

interface Section {
  subject: { id: number; name: string; academicYear?: string };
  bucket: DocumentTreeBucket;
}

interface Props {
  sections: Section[];
  wm: ReturnType<typeof useDocumentsWorkspaceManager>;
  isLoading: boolean;
}

/** Owner is the only permission that may restructure someone's layout; `edit` is content-only. */
const isOwned = (node: { permission: DocumentNodeDto["permission"] }) => node.permission === "owner";

const badgeFor = (permission: DocumentNodeDto["permission"]) => {
  if (permission === "owner") return null;
  return permission === "edit" ? ("canEdit" as const) : ("viewOnly" as const);
};

/**
 * Tapiz Docs shell over the shared finder browser.
 *
 * Maps documents and folders onto `FinderEntry` and turns the browser's move intents back into the
 * workspace manager's existing document/folder move calls, so the new presentation reuses every
 * service call the tree already used.
 */
export function DocumentBrowser({ sections, wm, isLoading }: Props) {
  const { t } = useTranslation("documents");
  const [location, setLocation] = useState<FinderLocation | null>(null);

  const roots = useMemo<FinderLevel[]>(
    () => sections.map(({ subject, bucket }) => ({
      subjectId: subject.id,
      subjectName: subject.name,
      subjectMeta: subject.academicYear,
      entries: [
        ...bucket.folders.map((folder) => ({
          kind: "folder" as const,
          id: folder.id,
          name: folder.name,
          parentId: folder.parentId ?? null,
          childCount:
            bucket.documents.filter((doc) => doc.folderId === folder.id).length
            + bucket.folders.filter((child) => child.parentId === folder.id).length,
          badge: badgeFor(folder.permission),
        })),
        ...bucket.documents.map((doc) => ({
          kind: "file" as const,
          id: doc.id,
          name: doc.title,
          parentId: doc.folderId ?? null,
          badge: badgeFor(doc.permission),
          busy: doc.editingByAssistantId != null,
          editedLabel: t("finder.editedAt", { when: timeAgo(doc.updatedAt) }),
        })),
      ],
    })),
    [sections, t],
  );

  const activeSection = location
    ? sections.find((section) => section.subject.id === location.subjectId) ?? null
    : null;

  const findDoc = (id: number): DocumentNodeDto | undefined =>
    activeSection?.bucket.documents.find((doc) => doc.id === id);
  const findFolder = (id: number): FolderNodeDto | undefined =>
    activeSection?.bucket.folders.find((folder) => folder.id === id);

  const handleMove = (entry: FinderEntry, targetFolderId: number | null) => {
    if (!activeSection) return;
    const actions = wm.getActions(activeSection.subject.id);

    if (entry.kind === "file") {
      const doc = findDoc(entry.id);
      if (!doc || !isOwned(doc)) return;
      if (targetFolderId == null) {
        actions.onMoveDocumentToRoot?.(doc);
        return;
      }
      const target = findFolder(targetFolderId);
      if (target) actions.onMoveDocument?.(doc, target);
      return;
    }

    if (entry.kind === "folder") {
      const folder = findFolder(entry.id);
      if (!folder || !isOwned(folder)) return;
      const target = targetFolderId != null ? findFolder(targetFolderId) ?? null : null;
      actions.onMoveFolder?.(folder, target);
    }
  };

  const canMove = (entry: FinderEntry): boolean => {
    if (entry.kind === "subject" || !activeSection) return false;
    const node = entry.kind === "file" ? findDoc(entry.id) : findFolder(entry.id);
    return node ? isOwned(node) : false;
  };

  const iconButton = (
    title: string,
    onClick: () => void,
    icon: React.ReactNode,
    tone: "default" | "danger" = "default",
  ) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
        tone === "danger"
          ? "text-signal-400 hover:bg-signal-400/10"
          : "text-txt-4 hover:bg-primary-300/10 hover:text-primary-300"
      }`}
    >
      {icon}
    </button>
  );

  const renderEntryActions = (entry: FinderEntry) => {
    if (!activeSection) return null;
    const actions = wm.getActions(activeSection.subject.id);

    if (entry.kind === "file") {
      const doc = findDoc(entry.id);
      if (!doc) return null;
      const owned = isOwned(doc);
      const canEdit = owned || doc.permission === "edit";
      return (
        <>
          {iconButton(t("pdf.download"), () => actions.onDownloadDocumentPdf?.(doc), <Icon.Download size={13} />)}
          {canEdit && iconButton(t("actions.rename"), () => actions.onRenameDocument?.(doc), <Icon.Edit size={13} />)}
          {canEdit && iconButton(t("actions.duplicate"), () => actions.onDuplicateDocument?.(doc), <Icon.Copy size={13} />)}
          {/* Any reader may save a copy as a faculty template; the API re-checks read access. */}
          {iconButton(t("templates.saveAs"), () => actions.onSaveAsTemplate?.(doc), <Icon.Star size={13} />)}
          {owned && iconButton(t("actions.delete"), () => actions.onDeleteDocument?.(doc), <Icon.Trash size={13} />, "danger")}
        </>
      );
    }

    if (entry.kind === "folder") {
      const folder = findFolder(entry.id);
      if (!folder || !isOwned(folder)) return null;
      return (
        <>
          {iconButton(t("actions.rename"), () => actions.onRenameFolder?.(folder), <Icon.Edit size={13} />)}
          {iconButton(t("actions.delete"), () => actions.onDeleteFolder?.(folder), <Icon.Trash size={13} />, "danger")}
        </>
      );
    }

    return null;
  };

  /**
   * Documents directly inside a location. Not recursive: the toolbar acts on what the user can
   * actually see, so "download all here" cannot silently pull in a subfolder they did not open.
   */
  const documentsHere = (current: FinderLocation) => {
    const section = sections.find(({ subject }) => subject.id === current.subjectId);
    if (!section) return [];
    return section.bucket.documents.filter((doc) => (doc.folderId ?? null) === current.folderId);
  };

  /*
   * Creating always produces something the user owns, so the toolbar is never gated. A new folder is
   * offered only while its parent would stay within the two-level cap.
   */
  const renderToolbar = (current: FinderLocation | null) => {
    if (!current) return null;
    const currentFolder = current.folderId != null ? findFolder(current.folderId) : null;
    const atMaxDepth = currentFolder?.parentId != null;
    return (
      <>
        {iconButton(
          t("finder.newHere"),
          () => wm.createDocument(current.subjectId, current.folderId),
          <Icon.Plus size={15} />,
        )}
        {!atMaxDepth && iconButton(
          t("finder.newFolderHere"),
          () => wm.createFolder(current.subjectId, current.folderId),
          <Icon.FolderPlus size={15} />,
        )}
        {/*
          * Downloads everything in the current folder as one ZIP. Hidden rather than disabled when
          * there is nothing here: an always-visible download on an empty folder reads as broken.
          */}
        {documentsHere(current).length > 0 && iconButton(
          t("finder.downloadAllHere"),
          () => wm.downloadAllHere(documentsHere(current).map((doc) => doc.id)),
          <Icon.Download size={15} />,
        )}
      </>
    );
  };

  return (
    <FinderBrowser
      roots={roots}
      location={location}
      onNavigate={setLocation}
      onOpenFile={(entry) => wm.setSelectedId(entry.id)}
      onMove={handleMove}
      canMove={canMove}
      renderEntryActions={renderEntryActions}
      renderToolbar={renderToolbar}
      selectedFileId={wm.selectedId}
      isLoading={isLoading}
      hideRootTitle
      emptyState={
        <div className="mx-1 mt-5 rounded-2xl border border-dashed border-border/70 bg-ink-100/75 px-4 py-6 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-300/10 text-primary-300">
            <Icon.FileText size={19} />
          </span>
          <strong className="mt-3 block text-sm font-semibold text-txt-1">{t("workspace.emptyTitle")}</strong>
          <span className="mt-1 block text-xs leading-5 text-txt-4">{t("tree.empty")}</span>
        </div>
      }
      labels={{
        subjectsTitle: t("finder.subjectsTitle"),
        back: t("finder.back"),
        itemCount: (count) => t("finder.itemCount", { count }),
      }}
    />
  );
}
