import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LogoMark } from "@tapizlabs/ui";
import type { Editor } from "@tiptap/react";
import { useDocument } from "../hooks/useDocument";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import type { TiptapDoc } from "../models/DocumentContent";
import { EMPTY_DOC } from "../models/DocumentContent";
import { DocumentEditorTiptap } from "./DocumentEditorTiptap";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentPdfConfigPanel } from "./DocumentPdfConfigPanel";
import { DocumentToolbar } from "./DocumentToolbar";
import { useToast } from "../../../shared/hooks/useToast";
import { APP_VERSION } from "../../dashboard/components/app-info-card/constants";

interface Props {
  documentId: number;
}

type RibbonTab = "home" | "insert" | "layout" | "references" | "review" | "header" | "footer" | "help";
const RIBBON_TABS: RibbonTab[] = ["home", "insert", "layout", "references", "review", "header", "footer", "help"];
const DISABLED_TABS: RibbonTab[] = ["layout", "references", "review"];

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
  const { data: doc, isLoading } = useDocument(documentId);

  const canEditPermission = doc?.permission === "owner" || doc?.permission === "edit";
  const { state: leaseState, sessionId, canEdit } = useDocumentLease(documentId, !!canEditPermission);
  const editable = canEdit;

  const draftRef = useRef<DocumentDraft>({
    content: EMPTY_DOC, headerConfig: {}, footerConfig: {},
  });
  const [headerConfig, setHeaderConfig] = useState<DocumentDraft["headerConfig"]>({});
  const [footerConfig, setFooterConfig] = useState<DocumentDraft["footerConfig"]>({});
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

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
    };
    setHeaderConfig(doc.headerConfig ?? {});
    setFooterConfig(doc.footerConfig ?? {});
  }, [doc]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const onContentChange = useCallback((content: TiptapDoc) => {
    draftRef.current = { ...draftRef.current, content };
    markDirty();
  }, [markDirty]);

  const onConfigChange = useCallback((next: Pick<DocumentDraft, "headerConfig" | "footerConfig">) => {
    setHeaderConfig(next.headerConfig);
    setFooterConfig(next.footerConfig);
    draftRef.current = { ...draftRef.current, ...next };
    markDirty();
  }, [markDirty]);
  
  const onEditorReady = useCallback((editor: Editor | null) => {
    setEditorInstance(editor);
  }, []);

  const onImageClick = useCallback(() => {
    showToast(t("editor.imageComingSoon"), false);
  }, [showToast, t]);

  const onManualSave = useCallback(() => {
    void flush();
  }, [flush]);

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
            <div className="min-w-0 text-sm truncate" style={{ color: "var(--color-txt-1)" }}>{doc.title} - Word</div>
          </div>
          <div className="shrink-0 text-xs font-semibold flex items-center gap-3">
            <SaveStatusIndicator status={status} leaseState={leaseState} />
          </div>
        </div>
        <div className="flex items-end gap-4 px-3 pt-0.5" style={{ color: "var(--color-txt-2)" }}>
          {RIBBON_TABS.map((tab) => {
            const isActive = activeTab === tab;
            const disabled = DISABLED_TABS.includes(tab);
            return (
              <button
                key={tab}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setActiveTab(tab)}
                className="pb-1.5 text-sm font-medium capitalize transition-opacity"
                style={{
                  // TODO: remove reduced-opacity disabled styling once these tabs are implemented in v2.
                  color: disabled ? "var(--color-txt-4)" : isActive ? "var(--color-txt-1)" : "var(--color-txt-2)",
                  opacity: disabled ? 0.46 : 1,
                  borderBottom: isActive ? "3px solid var(--color-primary-300)" : "3px solid transparent",
                }}
              >
                {tab === "header" ? t("pdf.header") : tab === "footer" ? t("pdf.footer") : t(`ribbon.${tab}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 min-h-0">
        {readOnlyNotice && (
          <div className="mx-5 mt-4 text-xs px-3 py-2 rounded-sm" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", color: "var(--color-txt-3)" }}>
            {readOnlyNotice}
          </div>
        )}

        <div className="flex-1 min-h-0">
          {activeTab === "help" ? (
            <HelpPanel t={t} />
          ) : DISABLED_TABS.includes(activeTab) ? (
            <FuturePanel title={tabTitle(activeTab, t)} description={t("ribbon.comingSoon")} />
          ) : (
            // Home / Insert / Header / Footer all keep the document visible; the strip above the
            // editor swaps between the formatting ribbon and the header/footer config controls.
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
                  onChange={onConfigChange}
                />
              )}
              <DocumentEditorTiptap
                key={documentId}
                content={doc.content ?? EMPTY_DOC}
                editable={editorEditable}
                header={headerConfig}
                footer={footerConfig}
                onChange={onContentChange}
                onReady={onEditorReady}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function tabTitle(tab: RibbonTab, t: (key: string) => string) {
  if (tab === "header") return t("pdf.header");
  if (tab === "footer") return t("pdf.footer");
  return t(`ribbon.${tab}`);
}

function FuturePanel({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6" style={{ background: "var(--color-ink-200)" }}>
      <div className="max-w-md rounded-md border px-6 py-6 text-center" style={{ borderColor: "var(--color-border)", background: "var(--color-ink-300)" }}>
        <div className="mb-2 text-lg font-semibold" style={{ color: "var(--color-txt-1)" }}>{title}</div>
        <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>{description}</div>
      </div>
    </div>
  );
}

function HelpPanel({ t }: { t: (key: string, options?: Record<string, unknown>) => string }) {
  return (
    <div className="h-full overflow-auto px-6 py-8" style={{ background: "var(--color-ink-200)" }}>
      <div className="mx-auto w-full max-w-5xl">
        {/* Hero */}
        <div
          className="relative overflow-hidden rounded-md border px-8 py-8"
          style={{
            borderColor: "var(--color-border-hi)",
            background: "linear-gradient(135deg, color-mix(in srgb, var(--color-primary-300) 10%, var(--color-ink-100)) 0%, var(--color-ink-100) 60%)",
          }}
        >
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-primary-300) 22%, transparent) 0%, transparent 70%)" }}
          />
          <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border"
              style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-000)", color: "var(--color-primary-300)" }}
            >
              <LogoMark size={36} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold" style={{ color: "var(--color-txt-1)" }}>{t("help.appName")}</h2>
                <span
                  className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.18em]"
                  style={{ border: "1px solid var(--color-primary-500)", color: "var(--color-primary-500)" }}
                >
                  {t("help.docsBadge")}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7" style={{ color: "var(--color-txt-2)" }}>
                {t("help.description")}
              </p>
              <span
                className="mt-3 inline-flex px-3 py-1 text-xs font-mono font-bold tracking-[0.18em] border"
                style={{ borderColor: "var(--color-border-hi)", color: "var(--color-primary-500)", background: "var(--color-ink-000)" }}
              >
                {t("help.release", { version: "1.0.2", core: APP_VERSION })}
              </span>
            </div>
          </div>
        </div>

        {/* Details + narrative */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-md border p-5" style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-100)" }}>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--color-txt-3)" }}>
              {t("help.detailsTitle")}
            </div>
            <InfoRow label={t("help.versionLabel")} value="v1.0.2" />
            <InfoRow label={t("help.environmentLabel")} value={t("help.environmentValue")} />
            <InfoRow label={t("help.platformLabel")} value={t("help.platformValue")} />
            <InfoRow label={t("help.authorLabel")} value="Tapiz Labs" />
            <InfoRow label={t("help.updatedLabel")} value={t("help.updatedValue")} last />
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-md border p-5" style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-100)" }}>
              <div className="mb-1.5 text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{t("help.aboutTitle")}</div>
              <div className="text-sm leading-7" style={{ color: "var(--color-txt-2)" }}>{t("help.aboutBody")}</div>
            </div>
            <div className="rounded-md border p-5" style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-100)" }}>
              <div className="mb-1.5 text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{t("help.releaseTitle")}</div>
              <div className="text-sm leading-7" style={{ color: "var(--color-txt-2)" }}>{t("help.releaseBody")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <div
      className="flex items-center justify-between py-3"
      style={{ borderBottom: last ? "none" : "1px solid var(--color-border)" }}
    >
      <span className="text-xs font-mono" style={{ color: "var(--color-txt-3)" }}>{label}</span>
      <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{value}</span>
    </div>
  );
}
