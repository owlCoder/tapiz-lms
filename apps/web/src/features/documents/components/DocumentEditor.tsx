import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton, SidePanel } from "@tapizlabs/ui";
import { DocsLogoMark } from "./DocsLogoMark";
import type { Editor } from "@tiptap/react";
import { useDocument } from "../hooks/useDocument";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import type { TiptapDoc } from "../models/DocumentContent";
import { EMPTY_DOC } from "../models/DocumentContent";
import type { PageConfig, HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import { useDocumentTitleEdit } from "../hooks/useDocumentTitleEdit";
import { useDocumentKeyboardShortcuts } from "../hooks/useDocumentKeyboardShortcuts";
import { useToast } from "../../../shared/hooks/useToast";
import { DocumentEditorTiptap } from "./DocumentEditorTiptap";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentPdfConfigPanel } from "./DocumentPdfConfigPanel";
import { DocumentToolbar } from "./DocumentToolbar";
import { HelpPanel } from "./editor/HelpPanel";
import { RibbonTabs } from "./editor/RibbonTabs";
import { type RibbonTab } from "./editor/ribbonTabTypes";
import { LayoutRibbon } from "./editor/LayoutRibbon";
import { ReviewPanel } from "./editor/ReviewPanel";
import { ReferencesPanel } from "./editor/ReferencesPanel";

interface Props {
  documentId: number;
}

/* Top-bar command glyphs - thematic icon set (lucide-style, currentColor). */
function SaveGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M2 2.5A1.5 1.5 0 0 1 3.5 1h5.8l2.7 2.7V11.5A1.5 1.5 0 0 1 10.5 13h-7A1.5 1.5 0 0 1 2 11.5v-9Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M4 1.8h4v3H4v-3Zm.2 8h5.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UndoGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function RedoGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </svg>
  );
}


/** Container: loads a document, manages the edit lease + autosave, and exposes title/PDF actions. */
export function DocumentEditor({ documentId }: Props) {
  const { t } = useTranslation(["documents", "common"]);
  const { showToast } = useToast();
  const { data: doc, isLoading } = useDocument(documentId);

  const canEditPermission = doc?.permission === "owner" || doc?.permission === "edit";
  const { state: leaseState, sessionId, canEdit } = useDocumentLease(documentId, !!canEditPermission);
  const editable = canEdit;

  const draftRef = useRef<DocumentDraft>({
    content: EMPTY_DOC, headerConfig: {}, footerConfig: {}, pageConfig: {},
  });
  const [headerConfig, setHeaderConfig] = useState<DocumentDraft["headerConfig"]>({});
  const [footerConfig, setFooterConfig] = useState<DocumentDraft["footerConfig"]>({});
  const [pageConfig, setPageConfig] = useState<PageConfig>({});
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [, setEditorTick] = useState(0);

  const { status, markDirty, flush } = useDocumentAutosave(documentId, draftRef, sessionId, editable);

  // After a 409 (lease lost/taken) further typing can never be saved, so lock the editor to avoid
  // a data-loss trap. The lease refresh tick will resolve the lease state shortly after.
  const editorEditable = editable && status !== "conflict";

  const { titleEditing, titleDraft, titleInputRef, setTitleDraft, onTitleDoubleClick, commitTitleRename, onTitleKeyDown } =
    useDocumentTitleEdit({ documentId, doc, editorEditable });

  useDocumentKeyboardShortcuts({ setActiveTab });

  // Reset word count when document switches so stale count from previous doc is not shown.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setWordCount(0);
  }, [documentId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Seed the draft/state when the document loads or switches.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!doc) return;
    draftRef.current = {
      content: doc.content ?? EMPTY_DOC,
      headerConfig: doc.headerConfig ?? {},
      footerConfig: doc.footerConfig ?? {},
      pageConfig: doc.pageConfig ?? {},
    };
    setHeaderConfig(doc.headerConfig ?? {});
    setFooterConfig(doc.footerConfig ?? {});
    setPageConfig(doc.pageConfig ?? {});
  }, [doc]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const onContentChange = useCallback((content: TiptapDoc) => {
    draftRef.current = { ...draftRef.current, content };
    markDirty();
  }, [markDirty]);

  const onHeaderFooterChange = useCallback((next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => {
    setHeaderConfig(next.headerConfig);
    setFooterConfig(next.footerConfig);
    draftRef.current = { ...draftRef.current, ...next };
    markDirty();
  }, [markDirty]);

  const onPageConfigChange = useCallback((next: PageConfig) => {
    setPageConfig(next);
    draftRef.current = { ...draftRef.current, pageConfig: next };
    markDirty();
  }, [markDirty]);

  const onEditorReady = useCallback((editor: Editor | null) => {
    setEditorInstance(editor);
  }, []);

  useEffect(() => {
    if (!editorInstance) return;
    const update = () => {
      setWordCount(editorInstance.storage?.characterCount?.words?.() ?? 0);
      // Undo/redo availability changes on every transaction (also formatting-only
      // ones that keep the word count identical), so always trigger a rerender.
      setEditorTick((tick) => tick + 1);
    };
    update();
    editorInstance.on("transaction", update);
    return () => { editorInstance.off("transaction", update); };
  }, [editorInstance]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (status === "dirty" || status === "saving") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [status]);

  const onImageClick = useCallback(() => {
    showToast(t("editor.imageComingSoon"), false);
  }, [showToast, t]);

  const onManualSave = useCallback(() => {
    void flush();
  }, [flush]);

  const readOnlyNotice = (() => {
    if (!doc) return null;
    if (!canEditPermission) return t("status.viewOnly");
    if (leaseState === "denied") return t("status.beingEdited");
    if (leaseState === "lost" || status === "conflict") return t("status.leaseLost");
    if (leaseState === "error") return t("status.leaseError");
    return null;
  })();

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-border/55 bg-ink-300/65 shadow-sm">
        {/* toolbar strip */}
        <div className="flex items-center gap-2.5 border-b border-border/45 px-4 py-3">
          <Skeleton className="h-5 w-5 rounded-md" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="ml-auto h-6 w-24 rounded-md" />
        </div>
        {/* document page */}
        <div className="flex flex-1 justify-center overflow-hidden bg-ink-400/25 p-6">
          <div className="w-full max-w-190 rounded-xl border border-border/50 bg-ink-200 p-10 shadow-lg">
            <Skeleton className="mb-6 h-6 w-2/3" />
            <Skeleton className="mb-3 h-3 w-full" />
            <Skeleton className="mb-3 h-3 w-11/12" />
            <Skeleton className="mb-3 h-3 w-full" />
            <Skeleton className="mb-6 h-3 w-4/5" />
            <Skeleton className="mb-3 h-3 w-full" />
            <Skeleton className="mb-3 h-3 w-10/12" />
            <Skeleton className="mb-3 h-3 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      </div>
    );
  }
  if (!doc) return <div className="flex flex-1 items-center justify-center rounded-3xl border border-border/55 bg-ink-300/50 p-8 text-sm text-txt-3">{t("notFound")}</div>;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-border/55 bg-ink-300/70 shadow-sm"
    >
      <div className="border-b border-border/45 bg-ink-300/90">
        <div className="flex min-h-12 items-center gap-3 px-4 py-2 text-txt-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1.5 text-txt-1" title={t("help.appName")}>
              <DocsLogoMark size={20} />
              <span className="hidden text-xs font-semibold tracking-tight text-txt-2 sm:inline">{t("help.docsBadge")}</span>
            </span>
            <div className="flex items-center gap-2 rounded-lg border border-primary-300/20 bg-primary-300/8 px-2 py-1 text-[11px] font-medium text-txt-2">
              <span>{t("workspace.autosave")}</span>
              <span className="inline-flex h-4 w-8 items-center rounded-full bg-txt-4/30 px-0.5">
                <span className="ml-auto h-3 w-3 rounded-full bg-primary-300" />
              </span>
            </div>
            <button
              type="button"
              onClick={onManualSave}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-200 hover:text-txt-1"
              title={`${t("actions.saveNow")} (Ctrl+S)`}
            >
              <SaveGlyph />
            </button>
            <button
              type="button"
              onClick={() => editorInstance?.chain().focus().undo().run()}
              disabled={!editorInstance?.can().undo()}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-200 hover:text-txt-1 disabled:pointer-events-none disabled:opacity-35"
              title={`${t("editor.undo")} (Ctrl+Z)`}
            >
              <UndoGlyph />
            </button>
            <button
              type="button"
              onClick={() => editorInstance?.chain().focus().redo().run()}
              disabled={!editorInstance?.can().redo()}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-200 hover:text-txt-1 disabled:pointer-events-none disabled:opacity-35"
              title={`${t("editor.redo")} (Ctrl+Y)`}
            >
              <RedoGlyph />
            </button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            {titleEditing ? (
              <input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => { void commitTitleRename(); }}
                onKeyDown={onTitleKeyDown}
                className="w-full min-w-0 rounded-lg border border-primary-300/35 bg-ink-200/70 px-3 py-1.5 text-center text-sm text-txt-1 outline-none"
              />
            ) : (
              <div
                className={`min-w-0 truncate text-sm font-medium text-txt-1 ${editorEditable ? "cursor-text" : "cursor-default"}`}
                onDoubleClick={onTitleDoubleClick}
              >
                {doc.title} · Tapiz Docs
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
            {editorInstance && wordCount > 0 && (
              <span className="text-xs text-txt-3">
                {wordCount} {t("review.words").toLowerCase()}
              </span>
            )}
            <SaveStatusIndicator status={status} leaseState={leaseState} />
          </div>
        </div>
        <RibbonTabs activeTab={activeTab} onTabChange={setActiveTab} onHelpClick={() => setIsHelpOpen(true)} />
      </div>

      <div className="flex-1 min-h-0">
        {readOnlyNotice && (
          <div className="mx-5 mt-4 rounded-xl border border-border/55 bg-ink-200/80 px-3.5 py-2.5 text-xs text-txt-3">
            {readOnlyNotice}
          </div>
        )}
        {/* ── Tab content ──────────────────────────────────────────────────────
            The editor is always mounted (key={documentId} remounts only on doc
            change, not on tab change). Panels render above the editor. */}
        <div className="flex flex-col flex-1 min-h-0">
          {activeTab === "review" && <ReviewPanel editor={editorInstance} />}
          {activeTab === "references" && <ReferencesPanel editor={editorInstance} />}
          {(activeTab === "home" || activeTab === "insert") && editorEditable && editorInstance && (
            <DocumentToolbar editor={editorInstance} onImageClick={onImageClick} mode={activeTab} />
          )}
          {(activeTab === "header" || activeTab === "footer") && (
            <DocumentPdfConfigPanel
              section={activeTab}
              header={headerConfig}
              footer={footerConfig}
              editable={editorEditable}
              onChange={onHeaderFooterChange}
            />
          )}
          {activeTab === "layout" && (
            <LayoutRibbon
              pageConfig={pageConfig}
              editable={editorEditable}
              editor={editorInstance}
              onChange={onPageConfigChange}
            />
          )}
          <DocumentEditorTiptap
            key={documentId}
            content={doc.content ?? EMPTY_DOC}
            editable={editorEditable}
            header={headerConfig}
            footer={footerConfig}
            pageConfig={pageConfig}
            onChange={onContentChange}
            onReady={onEditorReady}
          />
        </div>
      </div>

      <SidePanel
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        title={t("help.appName")}
        subtitle={t("help.docsBadge")}
        icon={<DocsLogoMark size={20} tone="mono" />}
        closeLabel={t("common:close")}
      >
        <HelpPanel />
      </SidePanel>
    </div>
  );
}
