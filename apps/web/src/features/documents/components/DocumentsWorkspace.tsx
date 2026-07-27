import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import { DocumentBrowser } from "./DocumentBrowser";
import { DocumentEditor } from "./DocumentEditor";
import { ShareDialog } from "./ShareDialog";
import { DocumentDeleteDialog, DocumentNameDialog } from "./DocumentActionDialogs";
import { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";

interface Props {
  subjects: Subject[];
}

/** Two-pane documents workspace: finder-style browser on the left, single-page editor on the right. */
export function DocumentsWorkspace({ subjects }: Props) {
  const { t } = useTranslation("documents");
  const wm = useDocumentsWorkspaceManager(subjects);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex min-h-0 flex-1 gap-4">
        <aside className="relative flex min-h-0 w-80 shrink-0 flex-col overflow-hidden rounded-3xl border border-border/55 bg-ink-200/65 shadow-sm 2xl:w-88">
          <Icon.FileText
            size={112}
            aria-hidden="true"
            className="pointer-events-none absolute -right-7 -top-6 rotate-6 text-primary-300 opacity-[0.04]"
          />
          <div className="relative px-3.5 pb-2.5 pt-3.5">
            <span className="block text-2xs font-bold uppercase tracking-[0.14em] text-primary-300">
              Tapiz Docs
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-txt-1">{t("workspace.subjectsLabel")}</span>
          </div>

          <div className="relative mx-3.5 mb-2 h-px bg-border/60" />

          <DocumentBrowser sections={wm.sections} wm={wm} isLoading={wm.isLoading} />
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          {wm.selectedId ? (
            <DocumentEditor key={wm.selectedId} documentId={wm.selectedId} />
          ) : (
            <div className="relative flex flex-1 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border border-border/55 bg-ink-300/45 px-6 py-12 text-center shadow-sm">
              <Icon.FileText size={190} className="pointer-events-none absolute -bottom-16 -right-10 rotate-12 text-primary-300 opacity-[0.035]" />
              <span className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300 shadow-sm">
                <Icon.FileText size={22} />
              </span>
              <p className="text-base font-semibold text-txt-1">{t("emptySelection")}</p>
              <p className="mt-1 max-w-sm text-sm leading-6 text-txt-3">{t("emptySelectionHint")}</p>
            </div>
          )}
        </section>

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
