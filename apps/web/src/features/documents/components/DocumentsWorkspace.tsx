import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { documentService } from "@stative/sdk/documents";
import { useQueryClient } from "@tanstack/react-query";
import type { Subject } from "../../../shared/models/Subject";
import { useArchiveImport, TAPIZ_DOC_ACCEPT } from "../../../shared/hooks/useArchiveImport";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useSubjectSwitcher } from "../../../shared/subject-switcher/useSubjectSwitcher";
import { documentTreeKey } from "../hooks/useDocumentTree";
import { DocumentDeleteDialog, DocumentNameDialog } from "./DocumentActionDialogs";
import { DocumentEditor } from "./DocumentEditor";
import { DocumentTemplateGallery } from "./DocumentTemplateGallery";
import { DocumentGallery } from "./gallery/DocumentGallery";
import { ShareDialog } from "./ShareDialog";
import { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";

/** A gallery of one subject's documents, or the editor of the open one. */
export function DocumentsWorkspace({ subjects }: { subjects: Subject[] }) {
  const { t } = useTranslation("documents");
  const wm = useDocumentsWorkspaceManager(subjects);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [folderId, setFolderId] = useState<number | null>(null);
  const subject = subjects.find((item) => item.id === subjectId) ?? subjects[0];
  // The editor holds one document of one subject, so the top bar offers a choice only in the gallery.
  useSubjectSwitcher(wm.selectedId == null ? subjects : [], subject?.id ?? null, (next) => {
    setSubjectId(next);
    setFolderId(null);
  });

  const importSubjectIdRef = useRef<number | null>(null);
  const importer = useArchiveImport({
    upload: async (file) => {
      const target = importSubjectIdRef.current;
      if (target == null) throw new Error("no subject");
      return (await documentService.importArchive(file, target)).data;
    },
    onImported: (created) => {
      // The tree is cached per subject, so it must be refetched or the new document stays invisible.
      void qc.invalidateQueries({ queryKey: documentTreeKey(created.subjectId) });
      wm.setSelectedId(created.id);
      showToast(t("actions.importSucceeded"), true);
    },
    onError: (error) => showToast(resolveApiError(error, t("actions.importFailed")), false),
  });

  return (
    <>
      {wm.selectedId ? (
        <DocumentEditor
          key={wm.selectedId}
          documentId={wm.selectedId}
          onBack={() => {
            wm.setSelectedId(null);
            // The gallery shows titles and change times, which the editor may have moved on from.
            void qc.invalidateQueries({ queryKey: ["documents", "tree"] });
          }}
        />
      ) : subject ? (
        <DocumentGallery
          subject={subject}
          wm={wm}
          folderId={folderId}
          importing={importer.importing}
          onFolder={setFolderId}
          onImport={() => {
            importSubjectIdRef.current = subject.id;
            importer.pick();
          }}
        />
      ) : null}
      <input {...importer.inputProps} accept={TAPIZ_DOC_ACCEPT} />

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

      <DocumentTemplateGallery
        open={wm.createTarget !== null}
        busy={wm.dialogBusy}
        subjects={subjects}
        defaultTarget={
          wm.createTarget?.subjectId != null
            ? { subjectId: wm.createTarget.subjectId, folderId: wm.createTarget.folderId }
            : null
        }
        onClose={() => {
          if (!wm.dialogBusy) wm.setCreateTarget(null);
        }}
        onCreate={wm.submitCreate}
      />
      <DocumentNameDialog state={wm.nameDialog} busy={wm.dialogBusy} onCancel={wm.closeNameDialog} onSubmit={wm.submitNameDialog} />
      <DocumentDeleteDialog state={wm.confirmDialog} busy={wm.dialogBusy} onCancel={wm.closeConfirmDialog} onConfirm={wm.submitConfirmDialog} />
    </>
  );
}
