import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Subject } from "../../../shared/models/Subject";
import { useToast } from "../../../shared/hooks/useToast";
import { documentTreeKey } from "../hooks/useDocumentTree";
import { useMarkSharedSeen } from "../hooks/useSharedBadge";
import type { DocumentNodeDto, SharePermission } from "../models/DocumentDto";
import type { DocumentTreeBucket, DocumentTreeDto } from "../models/DocumentTreeDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import { documentService, folderService } from "../services";
import type { DocumentsTab } from "./DocumentsTabs";
import type { DocumentTreeActions } from "./DocumentTree";

/** Share dialog target: a document or a folder, both sharable by the owner. */
export interface ShareTarget {
  kind: "document" | "folder";
  id: number;
  subjectId: number;
  ownerAssistantId: number;
}

const EMPTY_BUCKET: DocumentTreeBucket = { folders: [], documents: [] };

/** Orchestrates the documents workspace: tabs, selection, subject-grouped trees and share dialog. */
export function useDocumentsWorkspaceManager(subjects: Subject[]) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const qc = useQueryClient();
  const markSeen = useMarkSharedSeen();
  const treeQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: documentTreeKey(subject.id),
      queryFn: () => documentService.tree(subject.id).then((r) => r.data as DocumentTreeDto),
      staleTime: 15 * 1000,
    })),
  });

  const [tab, setTab] = useState<DocumentsTab>("mine");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);

  // Mark shared items as seen when the user opens the "Shared with me" tab.
  useEffect(() => {
    if (tab === "shared") void markSeen();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const treesBySubject = useMemo(() => {
    const map = new Map<number, DocumentTreeDto>();
    treeQueries.forEach((query, index) => {
      const subject = subjects[index];
      if (subject && query.data) map.set(subject.id, query.data);
    });
    return map;
  }, [subjects, treeQueries]);

  const sections = useMemo(() => subjects
    .map((subject) => {
      const tree = treesBySubject.get(subject.id);
      const bucket = (tab === "mine" ? tree?.mine : tree?.shared) ?? EMPTY_BUCKET;
      return { subject, bucket };
    })
    .filter(({ bucket }) => tab === "mine" || bucket.folders.length > 0 || bucket.documents.length > 0), [subjects, tab, treesBySubject]);

  const visibleDocumentIds = useMemo(
    () => new Set(sections.flatMap(({ bucket }) => bucket.documents.map((doc) => doc.id))),
    [sections],
  );

  useEffect(() => {
    if (selectedId != null && !visibleDocumentIds.has(selectedId)) setSelectedId(null);
  }, [selectedId, visibleDocumentIds]);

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

  const createDocument = (subjectId: number, folderId: number | null) =>
    run(async () => {
      const title = window.prompt(t("prompts.documentName"));
      if (!title) return;
      const doc = await documentService.create({ title, subjectId, folderId });
      await invalidate(subjectId);
      setSelectedId(doc.data.id);
    });

  const createFolder = (subjectId: number) =>
    run(async () => {
      const name = window.prompt(t("prompts.folderName"));
      if (!name) return;
      await folderService.create({ name, subjectId });
      await invalidate(subjectId);
    }, t("toasts.folderCreated"));

  const getActions = (subjectId: number): DocumentTreeActions => ({
    onSelect: setSelectedId,
    onDuplicateDocument: (doc: DocumentNodeDto) =>
      run(async () => {
        const copy = await documentService.duplicate(doc.id);
        await invalidate(subjectId);
        setSelectedId(copy.data.id);
      }, t("toasts.duplicated")),
    onDeleteDocument: (doc: DocumentNodeDto) =>
      run(async () => {
        if (!window.confirm(t("prompts.confirmDeleteDocument"))) return;
        await documentService.delete(doc.id);
        await invalidate(subjectId);
        if (selectedId === doc.id) setSelectedId(null);
      }, t("toasts.deleted")),
    onShareDocument: (doc: DocumentNodeDto) =>
      setShareTarget({ kind: "document", id: doc.id, subjectId, ownerAssistantId: doc.ownerAssistantId }),
    onRenameFolder: (folder: FolderNodeDto) =>
      run(async () => {
        const name = window.prompt(t("prompts.folderName"), folder.name);
        if (!name || name === folder.name) return;
        await folderService.update(folder.id, { name });
        await invalidate(subjectId);
      }),
    onDeleteFolder: (folder: FolderNodeDto) =>
      run(async () => {
        if (!window.confirm(t("prompts.confirmDeleteFolder"))) return;
        await folderService.delete(folder.id);
        await invalidate(subjectId);
      }, t("toasts.deleted")),
    onShareFolder: (folder: FolderNodeDto) =>
      setShareTarget({ kind: "folder", id: folder.id, subjectId, ownerAssistantId: folder.assistantId }),
  });

  const submitShare = (assistantId: number, permission: SharePermission) => {
    if (!shareTarget) return Promise.resolve();
    return shareTarget.kind === "document"
      ? documentService.share(shareTarget.id, assistantId, permission).then(() => invalidate(shareTarget.subjectId))
      : folderService.share(shareTarget.id, assistantId, permission).then(() => invalidate(shareTarget.subjectId));
  };

  return {
    tab, setTab,
    selectedId, setSelectedId,
    sections,
    isLoading: treeQueries.some((query) => query.isLoading),
    getActions,
    createDocument, createFolder,
    shareTarget, setShareTarget, submitShare,
  };
}
