import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSharedUnseenCount } from "../hooks/useSharedBadge";
import { DocumentsTabs } from "./DocumentsTabs";
import { DocumentTree } from "./DocumentTree";
import { DocumentEditor } from "./DocumentEditor";
import { ShareDialog } from "./ShareDialog";
import { useDocumentsWorkspaceManager } from "./useDocumentsWorkspaceManager";

interface Props {
  subjectId: number;
}

/** Two-pane documents workspace for a subject: tree (with tabs) on the left, editor on the right. */
export function DocumentsWorkspace({ subjectId }: Props) {
  const { t } = useTranslation("documents");
  const { data: sharedBadge = 0 } = useSharedUnseenCount();
  const wm = useDocumentsWorkspaceManager(subjectId);

  return (
    <div className="flex flex-1 min-h-0 gap-4">
      {/* Left: tree */}
      <aside
        className="w-72 shrink-0 flex flex-col min-h-0"
        style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}
      >
        <DocumentsTabs active={wm.tab} sharedBadge={sharedBadge} onChange={wm.setTab} />

        {wm.tab === "mine" && (
          <div className="flex items-center gap-2 px-2 py-2" style={{ borderBottom: "1px solid var(--color-border)" }}>
            <Button size="xs" variant="ghost" icon={<Icon.Plus size={13} />} onClick={() => wm.createDocument(null)}>
              {t("actions.newDocument")}
            </Button>
            <Button size="xs" variant="ghost" icon={<Icon.Plus size={13} />} onClick={wm.createFolder}>
              {t("actions.newFolder")}
            </Button>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto py-1">
          {wm.isLoading ? (
            <p className="text-xs px-2 py-4" style={{ color: "var(--color-txt-4)" }}>{t("loading")}</p>
          ) : (
            <DocumentTree
              bucket={wm.bucket}
              selectedId={wm.selectedId}
              ownerActions={wm.tab === "mine"}
              actions={wm.actions}
            />
          )}
        </div>
      </aside>

      {/* Right: editor */}
      <section className="flex-1 min-h-0 flex flex-col">
        {wm.selectedId ? (
          <DocumentEditor key={wm.selectedId} documentId={wm.selectedId} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm" style={{ color: "var(--color-txt-4)" }}>
            {t("emptySelection")}
          </div>
        )}
      </section>

      {wm.shareTarget && (
        <ShareDialog
          open
          subjectId={subjectId}
          ownerAssistantId={wm.shareTarget.ownerAssistantId}
          onClose={() => wm.setShareTarget(null)}
          onShare={wm.submitShare}
        />
      )}
    </div>
  );
}
