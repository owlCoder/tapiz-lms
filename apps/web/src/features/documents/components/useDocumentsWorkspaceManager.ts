import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Subject } from "../../../shared/models/Subject";
import { useToast } from "../../../shared/hooks/useToast";
import { createConcurrencyLimiter } from "../../../utils/concurrency";
import { documentTreeKey } from "../hooks/useDocumentTree";
import type { DocumentNodeDto, SharePermission } from "../models/DocumentDto";
import { mergeDocumentTreeBuckets, type DocumentTreeDto } from "../models/DocumentTreeDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import { documentService } from "@tapizlabs/sdk/documents";
import { downloadDocumentPdf } from "@tapizlabs/sdk/documents";
import { folderService } from "@tapizlabs/sdk/documents";
import type { DocumentTreeActions } from "./tree/documentTreeTypes";
import type { DocumentConfirmDialogState, DocumentNameDialogState } from "./DocumentActionDialogs";
import { getDocumentTemplate } from "../templates/documentTemplates";

/** Share dialog target: a document or a folder, both sharable by the owner. */
export interface ShareTarget {
  kind: "document" | "folder";
  id: number;
  subjectId: number;
  ownerAssistantId: number;
}

// Throttles the actual network fan-out across all subject document-tree
// queries to at most 4 in flight at once, regardless of how many subjects
// the user has (each fetch still gets its own react-query cache entry/loading
// state - only the underlying request is throttled).
const treeFetchLimiter = createConcurrencyLimiter(4);

/** Orchestrates the documents workspace: selection, subject-grouped trees and the share dialog. */
export function useDocumentsWorkspaceManager(subjects: Subject[]) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const treeQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: documentTreeKey(subject.id),
      queryFn: () => treeFetchLimiter(() => documentService.tree(subject.id).then((r) => r.data as DocumentTreeDto)),
      staleTime: 15 * 1000,
    })),
  });

  const [selectedId, setSelectedId] = useState<number | null>(null);
  /*
   * Non-null while the template gallery is open. Holds where the create started from: a subject and
   * folder when launched from the tree, a null subject when launched from the page header or the
   * empty state (the gallery then asks which subject).
   */
  const [createTarget, setCreateTarget] = useState<{ subjectId: number | null; folderId: number | null } | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [nameDialog, setNameDialog] = useState<DocumentNameDialogState | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<DocumentConfirmDialogState | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [pendingNameAction, setPendingNameAction] = useState<((value: string) => Promise<void>) | null>(null);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<(() => Promise<void>) | null>(null);

  const treesBySubject = useMemo(() => {
    const map = new Map<number, DocumentTreeDto>();
    treeQueries.forEach((query, index) => {
      const subject = subjects[index];
      if (subject && query.data) map.set(subject.id, query.data);
    });
    return map;
  }, [subjects, treeQueries]);

  // One tree per subject: owned and shared items live together and each row carries its own
  // permission, so there is nothing left to split them by.
  const sections = useMemo(() => subjects.map((subject) => ({
    subject,
    bucket: mergeDocumentTreeBuckets(treesBySubject.get(subject.id)),
  })), [subjects, treesBySubject]);

  const visibleDocumentIds = useMemo(
    () => new Set(sections.flatMap(({ bucket }) => bucket.documents.map((doc) => doc.id))),
    [sections],
  );

  // Selection is derived instead of pruned in an effect: a document no longer present in
  // the loaded tree simply yields no selection.
  const visibleSelectedId = selectedId != null && visibleDocumentIds.has(selectedId) ? selectedId : null;

  const run = async (fn: () => Promise<unknown>, okMsg?: string) => {
    try {
      await fn();
      if (okMsg) showToast(okMsg, true);
    } catch {
      showToast(t("errors.generic"), false);
    }
  };

  const invalidate = async (subjectId: number) => {
    await qc.invalidateQueries({ queryKey: documentTreeKey(subjectId) });
  };

  const closeNameDialog = () => {
    if (dialogBusy) return;
    setNameDialog(null);
    setPendingNameAction(null);
  };

  const closeConfirmDialog = () => {
    if (dialogBusy) return;
    setConfirmDialog(null);
    setPendingConfirmAction(null);
  };

  const openNameDialog = (state: DocumentNameDialogState, action: (value: string) => Promise<void>) => {
    setNameDialog(state);
    setPendingNameAction(() => action);
  };

  const openConfirmDialog = (state: DocumentConfirmDialogState, action: () => Promise<void>) => {
    setConfirmDialog(state);
    setPendingConfirmAction(() => action);
  };

  const submitNameDialog = async (value: string) => {
    if (!pendingNameAction) return;
    setDialogBusy(true);
    try {
      await pendingNameAction(value);
      setNameDialog(null);
      setPendingNameAction(null);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDialogBusy(false);
    }
  };

  const submitConfirmDialog = async () => {
    if (!pendingConfirmAction) return;
    setDialogBusy(true);
    try {
      await pendingConfirmAction();
      setConfirmDialog(null);
      setPendingConfirmAction(null);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDialogBusy(false);
    }
  };

  /*
   * Opens the template gallery rather than a bare name prompt: the gallery also picks the starter
   * content and the destination subject, so a create started away from the tree (page header, empty
   * state) is filed deliberately instead of defaulting to whichever subject sorts first.
   */
  const createDocument = (subjectId: number | null, folderId: number | null) =>
    setCreateTarget({ subjectId, folderId });

  /**
   * Creates the document with its starter body in one call.
   *
   * The template content rides along with the create rather than following as an update: content
   * writes are guarded by the edit lease, and a document nobody has opened yet holds no lease, so a
   * second call would be rejected.
   */
  const submitCreate = async (title: string, templateId: string, subjectId: number) => {
    setDialogBusy(true);
    try {
      // A folder only exists within its own subject, so choosing a different subject in the gallery
      // drops the folder and files the document at that subject's root.
      const folderId = createTarget?.subjectId === subjectId ? createTarget.folderId : null;
      const template = getDocumentTemplate(templateId);
      const created = await documentService.create({
        title,
        subjectId,
        folderId,
        ...(template && templateId !== "blank" ? { content: template.build() } : {}),
      });

      await invalidate(subjectId);
      setCreateTarget(null);
      setSelectedId(created.data.id);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDialogBusy(false);
    }
  };

  const createFolder = (subjectId: number, parentId: number | null = null) =>
    openNameDialog(
      { mode: "create-folder", initialValue: "" },
      async (name) => {
        await folderService.create({ name, subjectId, parentId });
        await invalidate(subjectId);
        showToast(t("toasts.folderCreated"), true);
      },
    );

  const getActions = (subjectId: number): DocumentTreeActions => ({
    onSelect: setSelectedId,
    onCreateDocumentInFolder: (folder: FolderNodeDto) => createDocument(subjectId, folder.id),
    onRenameDocument: (doc: DocumentNodeDto) =>
      openNameDialog(
        { mode: "rename-document", initialValue: doc.title },
        async (title) => {
          if (title === doc.title) return;
          await documentService.update(doc.id, { title });
          await invalidate(subjectId);
        },
      ),
    onDownloadDocumentPdf: (doc: DocumentNodeDto) =>
      run(async () => {
        const response = await documentService.get(doc.id);
        const fullDoc = response.data;
        await downloadDocumentPdf({
          title: fullDoc.title,
          content: fullDoc.content,
          header: fullDoc.headerConfig,
          footer: fullDoc.footerConfig,
          pageConfig: fullDoc.pageConfig,
        });
      }),
    onDuplicateDocument: (doc: DocumentNodeDto) =>
      run(async () => {
        const copy = await documentService.duplicate(doc.id);
        await invalidate(subjectId);
        setSelectedId(copy.data.id);
      }, t("toasts.duplicated")),
    onMoveDocument: (doc: DocumentNodeDto, targetFolder: FolderNodeDto) =>
      run(async () => {
        await documentService.move(doc.id, {
          subjectId,
          folderId: targetFolder.id,
          sortOrder: doc.sortOrder,
        });
        await invalidate(subjectId);
      }, t("toasts.moved")),
    onMoveDocumentToRoot: (doc: DocumentNodeDto) =>
      run(async () => {
        await documentService.move(doc.id, {
          subjectId,
          folderId: null,
          sortOrder: doc.sortOrder,
        });
        await invalidate(subjectId);
      }, t("toasts.moved")),
    onMoveFolder: (folder: FolderNodeDto, targetFolder: FolderNodeDto | null) =>
      run(async () => {
        await folderService.move(folder.id, {
          subjectId,
          parentId: targetFolder?.id ?? null,
          sortOrder: folder.sortOrder,
        });
        await invalidate(subjectId);
      }, t("toasts.moved")),
    onDeleteDocument: (doc: DocumentNodeDto) =>
      openConfirmDialog(
        { kind: "delete-document" },
        async () => {
          await documentService.delete(doc.id);
          await invalidate(subjectId);
          if (selectedId === doc.id) setSelectedId(null);
          showToast(t("toasts.deleted"), true);
        },
      ),
    onShareDocument: (doc: DocumentNodeDto) =>
      setShareTarget({ kind: "document", id: doc.id, subjectId, ownerAssistantId: doc.ownerAssistantId }),
    onRenameFolder: (folder: FolderNodeDto) =>
      openNameDialog(
        { mode: "rename-folder", initialValue: folder.name },
        async (name) => {
          if (name === folder.name) return;
          await folderService.update(folder.id, { name });
          await invalidate(subjectId);
        },
      ),
    onDeleteFolder: (folder: FolderNodeDto) =>
      openConfirmDialog(
        { kind: "delete-folder" },
        async () => {
          await folderService.delete(folder.id);
          await invalidate(subjectId);
          showToast(t("toasts.deleted"), true);
        },
      ),
    onShareFolder: (folder: FolderNodeDto) =>
      setShareTarget({ kind: "folder", id: folder.id, subjectId, ownerAssistantId: folder.assistantId }),
  });

  const submitShare = (assistantId: number, permission: SharePermission) => {
    if (!shareTarget) return Promise.resolve();
    return shareTarget.kind === "document"
      ? documentService.share(shareTarget.id, assistantId, permission).then(() => invalidate(shareTarget.subjectId))
      : folderService.share(shareTarget.id, assistantId, permission).then(() => invalidate(shareTarget.subjectId));
  };

  const submitUnshare = (assistantId: number) => {
    if (!shareTarget) return Promise.resolve();
    return shareTarget.kind === "document"
      ? documentService.unshare(shareTarget.id, assistantId).then(() => invalidate(shareTarget.subjectId))
      : folderService.unshare(shareTarget.id, assistantId).then(() => invalidate(shareTarget.subjectId));
  };

  return {
    selectedId: visibleSelectedId, setSelectedId,
    sections,
    isLoading: treeQueries.some((query) => query.isLoading),
    getActions,
    createDocument, createFolder,
    createTarget, setCreateTarget, submitCreate,
    nameDialog, confirmDialog, dialogBusy,
    closeNameDialog, closeConfirmDialog,
    submitNameDialog, submitConfirmDialog,
    shareTarget, setShareTarget, submitShare, submitUnshare,
  };
}
