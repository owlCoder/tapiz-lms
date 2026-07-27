import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { DocumentBrowser } from "./DocumentBrowser";
import { DocumentEditor } from "./DocumentEditor";
import { ShareDialog } from "./ShareDialog";
import { useArchiveImport, TAPIZ_DOC_ACCEPT } from "../../../shared/hooks/useArchiveImport";
import { documentService } from "@tapizlabs/sdk/documents";
import { useToast } from "../../../shared/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { documentTreeKey } from "../hooks/useDocumentTree";
import { DocumentDeleteDialog, DocumentNameDialog } from "./DocumentActionDialogs";
import { DocumentTemplateGallery } from "./DocumentTemplateGallery";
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
  /*
   * Imports land in the first subject's root: the empty state names no destination, and that is the
   * same fallback the create button beside it uses. The new document opens straight away, which is
   * the whole point of importing one.
   */
  const importer = useArchiveImport({
    upload: async (file) => {
      if (firstSubjectId == null) throw new Error("no subject");
      return (await documentService.importArchive(file, firstSubjectId)).data;
    },
    onImported: (created) => {
      // The tree is cached per subject, so it must be refetched or the new document stays invisible
      // in the browser behind the editor that just opened it.
      void qc.invalidateQueries({ queryKey: documentTreeKey(created.subjectId) });
      wm.setSelectedId(created.id);
      showToast(t("actions.importSucceeded"), true);
    },
    onError: () => showToast(t("actions.importFailed"), false),
  });

  return (
    /*
     * One shell holding both panes, matching the deck workspace exactly: the browser is an internal
     * column with a right border rather than a detached card, so Docs and Decks read as the same
     * surface. The shell owns the height, so the browser never resizes with the right pane.
     */
    <div className="documents-workspace relative flex min-h-0 w-full flex-none overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg">
      {!wm.selectedId ? (
        <div className="relative flex h-full w-80 shrink-0 flex-col overflow-hidden border-r border-border/60 bg-ink-200/65 2xl:w-88">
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
        <div className="flex min-w-0 flex-1 flex-col">
          <DocumentEditor
            key={wm.selectedId}
            documentId={wm.selectedId}
            onBack={() => wm.setSelectedId(null)}
          />
        </div>
      ) : (
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-ink-100 p-8">
          <div className="relative w-full max-w-3xl rounded-3xl border border-border/70 bg-ink-200/72 p-8 text-center shadow-xl">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-300/10 text-primary-300">
              <Icon.FileText size={25} />
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-txt-1">{t("emptySelection")}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-txt-3">
              {t("emptySelectionHint")}
            </p>
            {/* Opens the gallery, which asks for the template, name and destination subject. */}
            {firstSubjectId != null ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => wm.createDocument(null, null)}
                  className="btn-primary flex h-11 items-center gap-2 px-5 text-sm"
                >
                  <Icon.Plus size={16} />
                  {t("actions.newDocument")}
                </button>
                {/* Imports into the first subject: the empty state names no destination, and this
                    is the same fallback the create button above uses. */}
                <button
                  type="button"
                  onClick={importer.pick}
                  disabled={importer.importing}
                  className="btn-secondary flex h-11 items-center gap-2 px-5 text-sm disabled:pointer-events-none disabled:opacity-50"
                >
                  {importer.importing
                    ? <Icon.RefreshCw size={16} className="animate-spin" />
                    : <Icon.Upload size={16} />}
                  {importer.importing ? t("actions.importArchiveBusy") : t("actions.importArchive")}
                </button>
                <input {...importer.inputProps} accept={TAPIZ_DOC_ACCEPT} />
              </div>
            ) : null}
          </div>
        </div>
      )}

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
