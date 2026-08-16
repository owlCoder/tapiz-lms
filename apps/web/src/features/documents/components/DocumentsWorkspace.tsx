import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { DocumentBrowser } from "./DocumentBrowser";
import { DocumentEditor } from "./DocumentEditor";
import { ShareDialog } from "./ShareDialog";
import { useArchiveImport, TAPIZ_DOC_ACCEPT } from "../../../shared/hooks/useArchiveImport";
import { ArchiveImportSubjectDialog } from "../../../shared/components/ArchiveImportSubjectDialog";
import { documentService } from "@tapizlabs/sdk/documents";
import { useToast } from "../../../shared/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { documentTreeKey } from "../hooks/useDocumentTree";
import { DocumentDeleteDialog, DocumentNameDialog } from "./DocumentActionDialogs";
import { DocumentTemplateGallery } from "./DocumentTemplateGallery";
import { DocsEmptyState } from "./DocsEmptyState";
import { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";
import "./documentsWorkspace.css";

interface Props {
  subjects: Subject[];
  /**
   * Bumped by the page's header action to ask for a new document. A counter rather than a boolean,
   * because the create flow closes itself once the name dialog is submitted, so there is no "open"
   * state for the page to reset - each increment is one fresh request.
   */
  createRequest?: number;
}

/** Two-pane documents workspace: finder-style browser on the left, single-page editor on the right. */
export function DocumentsWorkspace({ subjects, createRequest = 0 }: Props) {
  const { t } = useTranslation("documents");
  const wm = useDocumentsWorkspaceManager(subjects);
  const firstSubjectId = subjects[0]?.id ?? null;

  /*
   * A create from the page header names no place in the tree, so the gallery opens with no subject
   * preselected and asks for one. The initial render is skipped so mounting the workspace never
   * opens the gallery on its own.
   */
  const lastCreateRequest = useRef(createRequest);
  useEffect(() => {
    if (createRequest === lastCreateRequest.current) return;
    lastCreateRequest.current = createRequest;
    wm.createDocument(null, null);
  }, [createRequest, wm]);

  const { showToast } = useToast();
  const qc = useQueryClient();
  const importSubjectIdRef = useRef<number | null>(null);
  const [importSubjectOpen, setImportSubjectOpen] = useState(false);

  const importer = useArchiveImport({
    upload: async (file) => {
      const subjectId = importSubjectIdRef.current;
      if (subjectId == null) throw new Error("no subject");
      return (await documentService.importArchive(file, subjectId)).data;
    },
    onImported: (created) => {
      importSubjectIdRef.current = null;
      // The tree is cached per subject, so it must be refetched or the new document stays invisible
      // in the browser behind the editor that just opened it.
      void qc.invalidateQueries({ queryKey: documentTreeKey(created.subjectId) });
      wm.setSelectedId(created.id);
      showToast(t("actions.importSucceeded"), true);
    },
    onError: () => {
      importSubjectIdRef.current = null;
      showToast(t("actions.importFailed"), false);
    },
  });

  /*
   * The empty state has no destination context. Unlike the old `subjects[0]` fallback, import asks
   * explicitly when several subjects are available, matching the create gallery beside it. With a
   * single subject the extra dialog would add no information, so the file picker opens directly.
   */
  const requestImport = () => {
    const onlySubject = subjects.length === 1 ? subjects[0] : undefined;
    if (onlySubject) {
      importSubjectIdRef.current = onlySubject.id;
      importer.pick();
      return;
    }
    setImportSubjectOpen(true);
  };

  return (
    /*
     * One shell holding both panes, matching the deck workspace exactly: the browser is an internal
     * column with a right border rather than a detached card, so Docs and Decks read as the same
     * surface. The shell owns the height, so the browser never resizes with the right pane.
     */
    <div className="documents-workspace relative flex min-h-0 w-full flex-none overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg">
      {!wm.selectedId ? (
        <div className="documents-browser-pane relative flex h-full w-80 shrink-0 flex-col overflow-hidden border-r border-border/60 bg-ink-200/65 2xl:w-88">
          {/* Thematic edge graphic, token-colored and pointer-transparent per the design guidelines. */}
          <Icon.FileText
            size={112}
            aria-hidden="true"
            className="pointer-events-none absolute -right-7 -top-6 rotate-6 text-primary-300 opacity-[0.04]"
          />
          <DocumentBrowser sections={wm.sections} wm={wm} isLoading={wm.isLoading} />
        </div>
      ) : null}

      {wm.selectedId ? (
        <div className="documents-editor-pane flex min-w-0 flex-1 flex-col">
          <DocumentEditor
            key={wm.selectedId}
            documentId={wm.selectedId}
            onBack={() => wm.setSelectedId(null)}
          />
        </div>
      ) : (
        firstSubjectId != null ? (
          <div className="documents-empty-pane contents">
            <DocsEmptyState
              importing={importer.importing}
              onCreate={() => wm.createDocument(null, null)}
              onImport={requestImport}
            />
            <input {...importer.inputProps} accept={TAPIZ_DOC_ACCEPT} />
          </div>
        ) : null
      )}

      <ArchiveImportSubjectDialog
        open={importSubjectOpen}
        subjects={subjects}
        title={t("actions.importArchive")}
        subjectLabel={t("templates.subjectLabel")}
        confirmLabel={t("actions.importArchive")}
        cancelLabel={t("actions.cancel")}
        accept={TAPIZ_DOC_ACCEPT}
        importing={importer.importing}
        onClose={() => setImportSubjectOpen(false)}
        onConfirm={(subjectId) => {
          importSubjectIdRef.current = subjectId;
          setImportSubjectOpen(false);
          importer.pick();
        }}
        onFileSelected={(subjectId, file) => {
          importSubjectIdRef.current = subjectId;
          setImportSubjectOpen(false);
          void importer.importFile(file);
        }}
      />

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
  );
}
