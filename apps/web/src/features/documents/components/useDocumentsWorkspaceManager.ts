import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Subject } from "../../../shared/models/Subject";
import { useToast } from "../../../shared/hooks/useToast";
import { useUndoableAction } from "../../../shared/hooks/useUndoableAction";
import { createConcurrencyLimiter } from "../../../utils/concurrency";
import { documentTreeKey } from "../hooks/useDocumentTree";
import type { DocumentNodeDto, SharePermission } from "../models/DocumentDto";
import type { TiptapDoc } from "../models/DocumentContent";
import { mergeDocumentTreeBuckets, type DocumentTreeDto } from "../models/DocumentTreeDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import { documentService } from "@tapizlabs/sdk/documents";
import { downloadDocumentPdf } from "@tapizlabs/sdk/documents";
import { folderService } from "@tapizlabs/sdk/documents";
import type { DocumentTreeActions } from "./tree/documentTreeTypes";
import type { DocumentConfirmDialogState, DocumentNameDialogState } from "./DocumentActionDialogs";
import { facultyTemplateIdFrom, getDocumentTemplate } from "../templates/documentTemplates";
import { documentTemplatesKey, fetchDocumentTemplate } from "../hooks/useDocumentTemplates";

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
const OPEN_DOCUMENT_KEY = "tapiz.docs.openDocumentId";

function restoredDocumentId(): number | null {
  const value = sessionStorage.getItem(OPEN_DOCUMENT_KEY);
  if (!value) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Orchestrates the documents workspace: selection, subject-grouped trees and the share dialog. */
export function useDocumentsWorkspaceManager(subjects: Subject[]) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const { runUndoable } = useUndoableAction();
  const qc = useQueryClient();
  const treeQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: documentTreeKey(subject.id),
      queryFn: () => treeFetchLimiter(() => documentService.tree(subject.id).then((r) => r.data as DocumentTreeDto)),
      staleTime: 15 * 1000,
    })),
  });

  const [selectedId, setSelectedIdState] = useState<number | null>(restoredDocumentId);
  const setSelectedId = useCallback((id: number | null) => {
    if (id == null) sessionStorage.removeItem(OPEN_DOCUMENT_KEY);
    else sessionStorage.setItem(OPEN_DOCUMENT_KEY, String(id));
    setSelectedIdState(id);
  }, []);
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

      /*
       * Two template sources: built-ins build their content locally, faculty ones are fetched.
       * The body is fetched here rather than with the gallery list so opening the picker does not
       * pull down every saved template's full document.
       */
      const facultyId = facultyTemplateIdFrom(templateId);
      let content: TiptapDoc | undefined;
      if (facultyId !== null) {
        content = (await fetchDocumentTemplate(facultyId)).content;
      } else {
        const template = getDocumentTemplate(templateId);
        if (template && templateId !== "blank") content = template.build();
      }

      const created = await documentService.create({
        title,
        subjectId,
        folderId,
        ...(content ? { content } : {}),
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
    onSaveAsTemplate: (doc: DocumentNodeDto) =>
      openNameDialog(
        // Seeded with the document's title: a template is usually named after what it came from.
        { mode: "save-as-template", initialValue: doc.title },
        async (name) => {
          try {
            await documentService.createTemplate({ documentId: doc.id, name });
            await qc.invalidateQueries({ queryKey: documentTemplatesKey });
            showToast(t("templates.saveAsSuccess"), true);
          } catch (error) {
            /*
             * Handled here rather than rethrown: `submitNameDialog` turns any throw into a generic
             * error toast, so rethrowing would show two. 409 means the faculty already has a
             * template by this name, which is worth saying plainly.
             */
            const status = (error as { response?: { status?: number } }).response?.status;
            showToast(
              status === 409 ? t("templates.saveAsDuplicate") : t("errors.generic"),
              false,
            );
          }
        },
      ),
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
    /*
     * Deferred rather than confirmed (proposal #112). The ten-second undo window *is* the safety
     * net, so a confirm dialog on top of it would be friction that asks the same question twice.
     * Nothing is sent until the window closes, which matters because the API has no undelete.
     */
    onDeleteDocument: (doc: DocumentNodeDto) => {
      if (selectedId === doc.id) setSelectedId(null);
      runUndoable({
        message: t("toasts.deleted"),
        commit: async () => {
          try {
            await documentService.delete(doc.id);
            await invalidate(subjectId);
          } catch {
            // The row is still on screen (nothing was optimistically removed), so a refetch is
            // enough to put the tree back in agreement with the server.
            await invalidate(subjectId);
            showToast(t("errors.generic"), false);
          }
        },
      });
    },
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

  /**
   * Downloads several documents as one ZIP (proposal #181).
   *
   * The archive is built server-side rather than zipping per-document downloads in the browser: the
   * images each document references live in storage the browser has no direct access to.
   */
  const downloadAllHere = (ids: number[]) =>
    run(() => documentService.downloadArchiveBulk(ids), t("toasts.bulkDownloaded"));

  return {
    selectedId: visibleSelectedId, setSelectedId,
    sections,
    isLoading: treeQueries.some((query) => query.isLoading),
    getActions,
    createDocument, createFolder, downloadAllHere,
    createTarget, setCreateTarget, submitCreate,
    nameDialog, confirmDialog, dialogBusy,
    closeNameDialog, closeConfirmDialog,
    submitNameDialog, submitConfirmDialog,
    shareTarget, setShareTarget, submitShare, submitUnshare,
  };
}
