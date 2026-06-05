import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useDocument } from "../hooks/useDocument";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import { downloadDocumentPdf } from "../services";
import type { TiptapDoc } from "../models/DocumentContent";
import { EMPTY_DOC } from "../models/DocumentContent";
import { DocumentEditorTiptap } from "./DocumentEditorTiptap";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentPdfConfigPanel } from "./DocumentPdfConfigPanel";

interface Props {
  documentId: number;
}

type EditorTab = "document" | "pdf";

/** Container: loads a document, manages the edit lease + autosave, and exposes title/PDF actions. */
export function DocumentEditor({ documentId }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const { data: doc, isLoading } = useDocument(documentId);

  const canEditPermission = doc?.permission === "owner" || doc?.permission === "edit";
  const { state: leaseState, sessionId, canEdit } = useDocumentLease(documentId, !!canEditPermission);
  const editable = canEdit;

  const draftRef = useRef<DocumentDraft>({
    title: "", content: EMPTY_DOC, headerConfig: {}, footerConfig: {},
  });
  const [title, setTitle] = useState("");
  const [headerConfig, setHeaderConfig] = useState<DocumentDraft["headerConfig"]>({});
  const [footerConfig, setFooterConfig] = useState<DocumentDraft["footerConfig"]>({});
  const [activeTab, setActiveTab] = useState<EditorTab>("document");
  const [downloading, setDownloading] = useState(false);

  const { status, markDirty, flush } = useDocumentAutosave(documentId, draftRef, sessionId, editable);

  // After a 409 (lease lost/taken) further typing can never be saved, so lock the editor to avoid
  // a data-loss trap. The lease refresh tick will resolve the lease state shortly after.
  const editorEditable = editable && status !== "conflict";

  // Seed the draft/state when the document loads or switches.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!doc) return;
    draftRef.current = {
      title: doc.title,
      content: doc.content ?? EMPTY_DOC,
      headerConfig: doc.headerConfig ?? {},
      footerConfig: doc.footerConfig ?? {},
    };
    setTitle(doc.title);
    setHeaderConfig(doc.headerConfig ?? {});
    setFooterConfig(doc.footerConfig ?? {});
  }, [doc]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const onContentChange = useCallback((content: TiptapDoc) => {
    draftRef.current = { ...draftRef.current, content };
    markDirty();
  }, [markDirty]);

  const onTitleChange = useCallback((value: string) => {
    setTitle(value);
    draftRef.current = { ...draftRef.current, title: value };
    markDirty();
  }, [markDirty]);

  const onConfigChange = useCallback((next: Pick<DocumentDraft, "headerConfig" | "footerConfig">) => {
    setHeaderConfig(next.headerConfig);
    setFooterConfig(next.footerConfig);
    draftRef.current = { ...draftRef.current, ...next };
    markDirty();
  }, [markDirty]);

  const onDownloadPdf = useCallback(async () => {
    if (!doc) return;
    setDownloading(true);
    try {
      await flush();
      await downloadDocumentPdf({
        title: draftRef.current.title || doc.title,
        content: draftRef.current.content,
        header: draftRef.current.headerConfig,
        footer: draftRef.current.footerConfig,
      });
    } catch {
      showToast(t("pdf.error"), false);
    } finally {
      setDownloading(false);
    }
  }, [doc, flush, showToast, t]);

  const readOnlyNotice = useMemo(() => {
    if (!doc) return null;
    if (!canEditPermission) return t("status.viewOnly");
    if (leaseState === "denied") return t("status.beingEdited");
    if (leaseState === "lost" || status === "conflict") return t("status.leaseLost");
    if (leaseState === "error") return t("status.leaseError");
    return null;
  }, [doc, canEditPermission, leaseState, status, t]);

  if (isLoading) return <div className="p-6 text-sm" style={{ color: "var(--color-txt-3)" }}>{t("loading")}</div>;
  if (!doc) return <div className="p-6 text-sm" style={{ color: "var(--color-txt-3)" }}>{t("notFound")}</div>;

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          disabled={!editorEditable}
          placeholder={t("titlePlaceholder")}
          className="flex-1 min-w-48 font-semibold"
        />
        <SaveStatusIndicator status={status} leaseState={leaseState} />
        <Button variant="secondary" size="sm" icon={<Icon.Download size={14} />} loading={downloading} onClick={onDownloadPdf}>
          {t("pdf.download")}
        </Button>
      </div>

      {readOnlyNotice && (
        <div className="text-xs px-3 py-2" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", color: "var(--color-txt-3)" }}>
          {readOnlyNotice}
        </div>
      )}

      <div className="flex items-center gap-2">
        {([
          ["document", t("workspace.editorTab")],
          ["pdf", t("workspace.pdfTab")],
        ] as const).map(([key, label]) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className="px-4 py-2 text-sm font-medium transition-colors"
              style={{
                color: isActive ? "#f8fafc" : "var(--color-txt-3)",
                background: isActive ? "color-mix(in srgb, #0b1220 72%, var(--color-ink-100))" : "transparent",
                border: `1px solid ${isActive ? "color-mix(in srgb, var(--color-border-hi) 70%, transparent)" : "var(--color-border)"}`,
                boxShadow: isActive ? "inset 0 0 0 1px rgba(255,255,255,0.03)" : "none",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {activeTab === "pdf" ? (
        <DocumentPdfConfigPanel
          header={headerConfig}
          footer={footerConfig}
          editable={editorEditable}
          onChange={onConfigChange}
        />
      ) : (
        <DocumentEditorTiptap
          key={documentId}
          content={doc.content ?? EMPTY_DOC}
          editable={editorEditable}
          header={headerConfig}
          footer={footerConfig}
          onChange={onContentChange}
        />
      )}
    </div>
  );
}
