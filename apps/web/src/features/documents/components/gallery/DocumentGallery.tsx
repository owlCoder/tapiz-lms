import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActionMenu, Button, Copy, Download, Edit, Ellipsis, EmptyState, FileText, Folder, FolderPlus, Plus, Search, Star, Trash, Upload, Users,
  type ActionMenuItem,
} from "@stative/ui";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import { LibraryFrame } from "../../../../shared/components/ui/LibraryFrame";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Subject } from "../../../../shared/models/Subject";
import { matchesQuery } from "../../../../utils/search";
import type { DocumentNodeDto } from "../../models/DocumentDto";
import type { FolderNodeDto } from "../../models/DocumentFolderDto";
import type { useDocumentsWorkspaceManager } from "../useDocumentsWorkspaceManager";
import { DocumentRow } from "./DocumentRow";
import { NewDocumentStrip } from "./NewDocumentStrip";

interface DocumentGalleryProps {
  subject: Subject;
  wm: ReturnType<typeof useDocumentsWorkspaceManager>;
  folderId: number | null;
  importing: boolean;
  onFolder: (folderId: number | null) => void;
  onImport: () => void;
}

/** Folders and documents of one subject, each document shown by the top of its first page. */
export function DocumentGallery({ subject, wm, folderId, importing, onFolder, onImport }: DocumentGalleryProps) {
  const { t } = useTranslation("documents");
  const [search, setSearch] = useState("");
  const bucket = wm.sections.find((entry) => entry.subject.id === subject.id)?.bucket;
  const folders = bucket?.folders ?? [];
  const documents = bucket?.documents ?? [];
  const actions = wm.getActions(subject.id);

  // A folder remembered from another subject, or deleted meanwhile, falls back to the top level.
  const current = folders.find((folder) => folder.id === folderId) ?? null;
  const query = search.trim();
  const here = documents.filter((doc) => (doc.folderId ?? null) === (current?.id ?? null));
  const shownDocuments = query ? documents.filter((doc) => matchesQuery(query, doc.title)) : here;
  const create = () => wm.createDocument(subject.id, current?.id ?? null);

  const documentActions = (doc: DocumentNodeDto): ActionMenuItem[] => {
    const owner = doc.permission === "owner";
    const canEdit = doc.permission !== "view";
    const targets = owner ? [
      ...(doc.folderId != null ? [{ key: "root", label: t("gallery.moveTo", { name: t("page.title") }), icon: <Folder size={15} />, onSelect: () => actions.onMoveDocumentToRoot?.(doc) }] : []),
      ...folders.filter((folder) => folder.permission === "owner" && folder.id !== doc.folderId)
        .map((folder) => ({ key: `folder-${folder.id}`, label: t("gallery.moveTo", { name: folder.name }), icon: <Folder size={15} />, onSelect: () => actions.onMoveDocument?.(doc, folder) })),
    ] : [];
    return [
      ...(canEdit ? [{ key: "rename", label: t("actions.rename"), icon: <Edit size={15} />, onSelect: () => actions.onRenameDocument?.(doc) }] : []),
      ...(owner ? [{ key: "share", label: t("actions.share"), icon: <Users size={15} />, onSelect: () => actions.onShareDocument?.(doc) }] : []),
      ...(canEdit ? [{ key: "duplicate", label: t("actions.duplicate"), icon: <Copy size={15} />, onSelect: () => actions.onDuplicateDocument?.(doc) }] : []),
      { key: "template", label: t("templates.saveAs"), icon: <Star size={15} />, onSelect: () => actions.onSaveAsTemplate?.(doc) },
      ...targets,
      ...(owner ? [{ key: "delete", label: t("actions.delete"), icon: <Trash size={15} />, danger: true, onSelect: () => actions.onDeleteDocument?.(doc) }] : []),
    ];
  };

  const folderActions = (folder: FolderNodeDto): ActionMenuItem[] => {
    if (folder.permission !== "owner") return [];
    // Folders nest two deep, so one that has folders of its own stays at the top.
    const movable = !folders.some((child) => child.parentId === folder.id);
    const targets = movable ? [
      ...(folder.parentId != null ? [{ key: "root", label: t("gallery.moveTo", { name: t("page.title") }), icon: <Folder size={15} />, onSelect: () => actions.onMoveFolder?.(folder, null) }] : []),
      ...folders.filter((other) => other.permission === "owner" && other.parentId == null && other.id !== folder.id && other.id !== folder.parentId)
        .map((other) => ({ key: `folder-${other.id}`, label: t("gallery.moveTo", { name: other.name }), icon: <Folder size={15} />, onSelect: () => actions.onMoveFolder?.(folder, other) })),
    ] : [];
    return [
      { key: "rename", label: t("actions.rename"), icon: <Edit size={15} />, onSelect: () => actions.onRenameFolder?.(folder) },
      { key: "share", label: t("actions.share"), icon: <Users size={15} />, onSelect: () => actions.onShareFolder?.(folder) },
      ...targets,
      { key: "delete", label: t("actions.delete"), icon: <Trash size={15} />, danger: true, onSelect: () => actions.onDeleteFolder?.(folder) },
    ];
  };

  return (
    <div className="w-full space-y-3">
      <ScreenTitle title={t("page.title")} subtitle={`${subject.name} · ${t("gallery.documentCount", { count: documents.length })}`}>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<Upload size={15} />} loading={importing} onClick={onImport}>{t("actions.importArchive")}</Button>
          <Button variant="primary" icon={<Plus size={16} />} onClick={create}>{t("actions.newDocument")}</Button>
        </div>
      </ScreenTitle>

      <FileStorageNotice />

      <NewDocumentStrip
        busy={wm.dialogBusy}
        onCreate={(title, templateId) => { void wm.submitCreate(title, templateId, subject.id, current?.id ?? null); }}
        onMore={create}
      />

      <LibraryFrame
        className="lg:h-[calc(100dvh-25rem)] lg:min-h-80"
        railLabel={t("gallery.path")}
        rootLabel={t("page.title")}
        rootIcon={<FileText size={17} />}
        rootCount={documents.filter((doc) => doc.folderId == null).length}
        currentId={current?.id ?? null}
        dragType="application/x-document"
        folders={folders.map((folder) => ({
          id: folder.id,
          parentId: folder.parentId ?? null,
          name: folder.name,
          count: documents.filter((doc) => doc.folderId === folder.id).length,
          menuLabel: t("gallery.folderActions", { title: folder.name }),
          actions: folderActions(folder),
        }))}
        onOpen={(next) => { setSearch(""); onFolder(next); }}
        onDropItem={(targetId, itemId) => {
          const folder = folders.find((entry) => entry.id === targetId);
          const doc = documents.find((entry) => entry.id === itemId);
          if (folder?.permission === "owner" && doc?.permission === "owner") actions.onMoveDocument?.(doc, folder);
        }}
        railFooter={/* Folders nest two deep. */
          !current?.parentId && <Button variant="ghost" fullWidth icon={<FolderPlus size={15} />} onClick={() => wm.createFolder(subject.id, current?.id ?? null)}>{t("actions.newFolder")}</Button>}
        toolbar={
          <>
            <ListSearchInput className="min-w-0 flex-1 sm:w-72 sm:flex-none" value={search} onChange={setSearch} placeholder={t("gallery.search")} />
            {!query && here.length > 0 && (
              <span className="ml-auto">
                <ActionMenu
                  label={t("gallery.more")}
                  icon={<Ellipsis size={16} />}
                  buttonVariant="ghost"
                  buttonIconOnly
                  items={[{ key: "zip", label: t("finder.downloadAllHere"), icon: <Download size={15} />, onSelect: () => wm.downloadAllHere(here.map((doc) => doc.id)) }]}
                />
              </span>
            )}
          </>
        }
      >
        {wm.isLoading ? <PageLoadingState /> : shownDocuments.length > 0 ? (
          <>
          <div className="flex items-center gap-3 border-b border-(--tapiz-card-border) px-2 pb-1.5 text-xs font-semibold text-txt-3" aria-hidden="true">
            <span className="flex-1 pl-11">{t("word.columnName")}</span>
            <span className="hidden w-32 sm:block">{t("word.columnChanged")}</span>
            <span className="hidden w-28 md:block">{t("word.columnAccess")}</span>
            <span className="w-8" />
          </div>
          <ul>
            {shownDocuments.map((doc) => (
              <DocumentRow key={doc.id} document={doc} actions={documentActions(doc)} onOpen={() => wm.setSelectedId(doc.id)} />
            ))}
          </ul>
          </>
        ) : (
          query
              ? <EmptyState surface={false} icon={<Search />} title={t("gallery.noMatches")} />
              : <EmptyState surface={false} size="large" icon={<FileText />} title={t("gallery.emptyTitle")} description={t("gallery.emptyDescription")} action={<Button variant="primary" icon={<Plus size={16} />} onClick={create}>{t("actions.newDocument")}</Button>} />
        )}
      </LibraryFrame>
    </div>
  );
}
