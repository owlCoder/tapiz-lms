import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { LogoMark } from "@tapizlabs/ui";
import type { Editor } from "@tiptap/react";
import { useQueryClient } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/documents";
import { useDocument, documentKey } from "../hooks/useDocument";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import type { TiptapDoc } from "../models/DocumentContent";
import { EMPTY_DOC } from "../models/DocumentContent";
import type { PageConfig, HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import { documentTreeKey } from "../hooks/useDocumentTree";
import { DocumentEditorTiptap } from "./DocumentEditorTiptap";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentPdfConfigPanel } from "./DocumentPdfConfigPanel";
import { DocumentToolbar } from "./DocumentToolbar";
import { HelpPanel } from "./editor/HelpPanel";
import { RibbonTabs } from "./editor/RibbonTabs";
import { type RibbonTab } from "./editor/ribbonTabTypes";
import { useToast } from "../../../shared/hooks/useToast";

import { LayoutRibbon } from "./editor/LayoutRibbon";
import { ReviewPanel } from "./editor/ReviewPanel";
import { ReferencesPanel } from "./editor/ReferencesPanel";

interface Props {
  documentId: number;
}

function SaveGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M2 2.5A1.5 1.5 0 0 1 3.5 1h5.8l2.7 2.7V11.5A1.5 1.5 0 0 1 10.5 13h-7A1.5 1.5 0 0 1 2 11.5v-9Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M4 1.8h4v3H4v-3Zm.2 8h5.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}


/** Container: loads a document, manages the edit lease + autosave, and exposes title/PDF actions. */
export function DocumentEditor({ documentId }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const qc = useQueryClient();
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
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [titleEditing, setTitleEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  const { status, markDirty, flush } = useDocumentAutosave(documentId, draftRef, sessionId, editable);

  // After a 409 (lease lost/taken) further typing can never be saved, so lock the editor to avoid
  // a data-loss trap. The lease refresh tick will resolve the lease state shortly after.
  const editorEditable = editable && status !== "conflict";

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

  useEffect(() => {
    const TABS: RibbonTab[] = ["home", "insert", "layout", "references", "review", "header", "footer"];
    const handler = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < TABS.length) {
        e.preventDefault();
        setActiveTab(TABS[idx]!);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const onImageClick = useCallback(() => {
    showToast(t("editor.imageComingSoon"), false);
  }, [showToast, t]);

  const onManualSave = useCallback(() => {
    void flush();
  }, [flush]);

  const onTitleDoubleClick = () => {
    if (!editorEditable || !doc) return;
    setTitleDraft(doc.title);
    setTitleEditing(true);
    setTimeout(() => {
      titleInputRef.current?.select();
    }, 0);
  };

  const commitTitleRename = useCallback(async () => {
    if (!doc) return;
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== doc.title) {
      try {
        await documentService.update(documentId, { title: trimmed });
        await qc.invalidateQueries({ queryKey: documentKey(documentId) });
        await qc.invalidateQueries({ queryKey: documentTreeKey(doc.subjectId) });
      } catch {
        showToast(t("errors.generic"), false);
      }
    }
    setTitleEditing(false);
  }, [doc, titleDraft, documentId, qc, showToast, t]);

  const onTitleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      void commitTitleRename();
    } else if (e.key === "Escape") {
      setTitleEditing(false);
    }
  };

  const readOnlyNotice = (() => {
    if (!doc) return null;
    if (!canEditPermission) return t("status.viewOnly");
    if (leaseState === "denied") return t("status.beingEdited");
    if (leaseState === "lost" || status === "conflict") return t("status.leaseLost");
    if (leaseState === "error") return t("status.leaseError");
    return null;
  })();

  if (isLoading) return <div className="p-6 text-sm" style={{ color: "var(--color-txt-3)" }}>{t("loading")}</div>;
  if (!doc) return <div className="p-6 text-sm" style={{ color: "var(--color-txt-3)" }}>{t("notFound")}</div>;

  // ── Tab content switch ──────────────────────────────────────────────────────
  const renderTabContent = () => {
    if (activeTab === "help") return <HelpPanel />;
    if (activeTab === "review") return (
      <div className="flex flex-col flex-1 min-h-0">
        <ReviewPanel editor={editorInstance} />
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
    );
    if (activeTab === "references") return (
      <div className="flex flex-col flex-1 min-h-0">
        <ReferencesPanel editor={editorInstance} />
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
    );

    return (
      <div className="flex flex-col flex-1 min-h-0">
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
    );
  };

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
      style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)", boxShadow: "0 18px 40px rgba(15, 23, 42, 0.16)" }}
    >
      <div
        style={{
          background: "var(--color-ink-300)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        <div className="flex items-center gap-2.5 px-3 py-1.5" style={{ color: "var(--color-txt-1)" }}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1.5" title={t("help.appName")}>
              <LogoMark size={20} />
              <span className="hidden text-[11px] font-semibold tracking-tight sm:inline" style={{ color: "var(--color-txt-2)" }}>{t("help.docsBadge")}</span>
            </span>
            <div
              className="flex items-center gap-2 rounded-full px-2 py-0.5 text-[11px] font-medium"
              style={{
                background: "color-mix(in srgb, var(--color-primary-300) 10%, transparent)",
                color: "var(--color-txt-2)",
                border: "1px solid color-mix(in srgb, var(--color-primary-300) 24%, transparent)",
              }}
            >
              <span>{t("workspace.autosave")}</span>
              <span
                className="inline-flex h-4 w-8 items-center rounded-full px-0.5"
                style={{ background: "color-mix(in srgb, var(--color-txt-4) 28%, transparent)" }}
              >
                <span className="ml-auto h-3 w-3 rounded-full" style={{ background: "var(--color-primary-300)" }} />
              </span>
            </div>
            <button type="button" onClick={onManualSave} className="text-sm opacity-80 transition-opacity hover:opacity-100" title={t("actions.saveNow")} style={{ color: "var(--color-txt-2)" }}><SaveGlyph /></button>
            <button type="button" onClick={() => editorInstance?.chain().focus().undo().run()} className="text-sm opacity-80 transition-opacity hover:opacity-100" title={t("editor.undo")} style={{ color: "var(--color-txt-2)" }}>↶</button>
            <button type="button" onClick={() => editorInstance?.chain().focus().redo().run()} className="text-sm opacity-80 transition-opacity hover:opacity-100" title={t("editor.redo")} style={{ color: "var(--color-txt-2)" }}>↷</button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            {titleEditing ? (
              <input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => { void commitTitleRename(); }}
                onKeyDown={onTitleKeyDown}
                className="min-w-0 w-full text-sm text-center bg-transparent outline-none"
                style={{
                  color: "var(--color-txt-1)",
                  borderBottom: "1px solid var(--color-primary-300)",
                }}
              />
            ) : (
              <div
                className="min-w-0 text-sm truncate"
                style={{ color: "var(--color-txt-1)", cursor: editorEditable ? "text" : "default" }}
                onDoubleClick={onTitleDoubleClick}
              >
                {doc.title} - Tapiz Docs
              </div>
            )}
          </div>
          <div className="shrink-0 text-xs font-semibold flex items-center gap-3">
            {editorInstance && wordCount > 0 && (
              <span className="text-xs" style={{ color: "var(--color-txt-3)" }}>
                {wordCount} {t("review.words").toLowerCase()}
              </span>
            )}
            <SaveStatusIndicator status={status} leaseState={leaseState} />
          </div>
        </div>
        <RibbonTabs activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      <div className="flex-1 min-h-0">
        {readOnlyNotice && (
          <div className="mx-5 mt-4 text-xs px-3 py-2 rounded-sm" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", color: "var(--color-txt-3)" }}>
            {readOnlyNotice}
          </div>
        )}
        <div className="flex-1 min-h-0">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
