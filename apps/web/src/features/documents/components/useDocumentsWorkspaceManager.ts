import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../../shared/hooks/useToast";
import { useDocumentTree, useDocumentTreeMutations } from "../hooks/useDocumentTree";
import { useMarkSharedSeen } from "../hooks/useSharedBadge";
import type { DocumentNodeDto, SharePermission } from "../models/DocumentDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import type { DocumentsTab } from "./DocumentsTabs";
import type { DocumentTreeActions } from "./DocumentTree";

/** Share dialog target: a document or a folder, both sharable by the owner. */
export interface ShareTarget {
  kind: "document" | "folder";
  id: number;
  ownerAssistantId: number;
}

/** Orchestrates the documents workspace: tabs, selection, CRUD actions and the share dialog. */
export function useDocumentsWorkspaceManager(subjectId: number) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const { data: tree, isLoading } = useDocumentTree(subjectId);
  const m = useDocumentTreeMutations(subjectId);
  const markSeen = useMarkSharedSeen();

  const [tab, setTab] = useState<DocumentsTab>("mine");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);

  // Mark shared items as seen when the user opens the "Shared with me" tab.
  useEffect(() => {
    if (tab === "shared") void markSeen();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const bucket = useMemo(
    () => (tab === "mine" ? tree?.mine : tree?.shared) ?? { folders: [], documents: [] },
    [tab, tree],
  );

  const run = async (fn: () => Promise<unknown>, okMsg?: string) => {
    try {
      await fn();
      if (okMsg) showToast(okMsg, true);
    } catch {
      showToast(t("errors.generic"), false);
    }
  };

  const createDocument = (folderId: number | null) =>
    run(async () => {
      const title = window.prompt(t("prompts.documentName"));
      if (!title) return;
      const doc = await m.createDocument({ title, subjectId, folderId });
      setSelectedId(doc.id);
    });

  const createFolder = () =>
    run(async () => {
      const name = window.prompt(t("prompts.folderName"));
      if (!name) return;
      await m.createFolder({ name, subjectId });
    }, t("toasts.folderCreated"));

  const actions: DocumentTreeActions = {
    onSelect: setSelectedId,
    onDuplicateDocument: (doc: DocumentNodeDto) =>
      run(async () => {
        const copy = await m.duplicateDocument(doc.id);
        setSelectedId(copy.id);
      }, t("toasts.duplicated")),
    onDeleteDocument: (doc: DocumentNodeDto) =>
      run(async () => {
        if (!window.confirm(t("prompts.confirmDeleteDocument"))) return;
        await m.deleteDocument(doc.id);
        if (selectedId === doc.id) setSelectedId(null);
      }, t("toasts.deleted")),
    onShareDocument: (doc: DocumentNodeDto) =>
      setShareTarget({ kind: "document", id: doc.id, ownerAssistantId: doc.ownerAssistantId }),
    onRenameFolder: (folder: FolderNodeDto) =>
      run(async () => {
        const name = window.prompt(t("prompts.folderName"), folder.name);
        if (!name || name === folder.name) return;
        await m.updateFolder(folder.id, { name });
      }),
    onDeleteFolder: (folder: FolderNodeDto) =>
      run(async () => {
        if (!window.confirm(t("prompts.confirmDeleteFolder"))) return;
        await m.deleteFolder(folder.id);
      }, t("toasts.deleted")),
    onShareFolder: (folder: FolderNodeDto) =>
      setShareTarget({ kind: "folder", id: folder.id, ownerAssistantId: folder.assistantId }),
  };

  const submitShare = (assistantId: number, permission: SharePermission) => {
    if (!shareTarget) return Promise.resolve();
    return shareTarget.kind === "document"
      ? m.shareDocument(shareTarget.id, assistantId, permission)
      : m.shareFolder(shareTarget.id, assistantId, permission);
  };

  return {
    tab, setTab,
    selectedId, setSelectedId,
    bucket, isLoading,
    actions,
    createDocument, createFolder,
    shareTarget, setShareTarget, submitShare,
  };
}
