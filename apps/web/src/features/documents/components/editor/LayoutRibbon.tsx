import { useTranslation } from "react-i18next";
import type { PageConfig, PageOrientation, PageSize, PageMargin } from "../../models/DocumentConfig";
import { RibbonGroup, Row, ToolbarButton, ToolbarSelect } from "./ribbonPrimitives";
import type { Editor } from "@tiptap/react";

function PageBreakIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12h16M4 7h6M4 17h6M14 7h6M14 17h6" strokeDasharray="2 2" />
    </svg>
  );
}

interface Props {
  pageConfig: PageConfig;
  editable: boolean;
  editor: Editor | null;
  onChange: (next: PageConfig) => void;
}

/**
 * Layout ribbon — orientation, page size, margin selects + page-break insert.
 * pageConfig is persisted as jsonb; does NOT yet affect PDF output (follow-up ticket).
 */
export function LayoutRibbon({ pageConfig, editable, editor, onChange }: Props) {
  const { t } = useTranslation("documents");

  const set = <K extends keyof PageConfig>(key: K, value: PageConfig[K]) =>
    onChange({ ...pageConfig, [key]: value });

  const orientationOptions: { value: PageOrientation; label: string }[] = [
    { value: "portrait",  label: t("layout.portrait") },
    { value: "landscape", label: t("layout.landscape") },
  ];

  const sizeOptions: { value: PageSize; label: string }[] = [
    { value: "A4",     label: t("layout.sizeA4") },
    { value: "Letter", label: t("layout.sizeLetter") },
  ];

  const marginOptions: { value: PageMargin; label: string }[] = [
    { value: "normal", label: t("layout.marginNormal") },
    { value: "narrow", label: t("layout.marginNarrow") },
    { value: "wide",   label: t("layout.marginWide") },
  ];

  return (
    <div
      className="flex items-stretch gap-0 overflow-x-auto px-1 py-1"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      <RibbonGroup label={t("layout.groupPage")}>
        <Row>
          <ToolbarSelect<PageOrientation>
            title={t("layout.orientation")}
            value={pageConfig.orientation ?? "portrait"}
            onChange={(v) => set("orientation", v)}
            options={orientationOptions}
            width={110}
          />
        </Row>
        <Row>
          <ToolbarSelect<PageSize>
            title={t("layout.size")}
            value={pageConfig.size ?? "A4"}
            onChange={(v) => set("size", v)}
            options={sizeOptions}
            width={110}
          />
        </Row>
      </RibbonGroup>

      <RibbonGroup label={t("layout.groupMargins")}>
        <Row>
          <ToolbarSelect<PageMargin>
            title={t("layout.margin")}
            value={pageConfig.margin ?? "normal"}
            onChange={(v) => set("margin", v)}
            options={marginOptions}
            width={110}
          />
        </Row>
      </RibbonGroup>

      <RibbonGroup label={t("layout.groupInsert")}>
        <Row>
          <ToolbarButton
            title={t("layout.pageBreak")}
            disabled={!editable || !editor}
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <PageBreakIcon />
          </ToolbarButton>
        </Row>
      </RibbonGroup>

      <div className="flex max-w-55 items-center px-3">
        <p className="text-[11px] leading-4" style={{ color: "var(--color-txt-4)" }}>
          {t("layout.previewNote")}
        </p>
      </div>
    </div>
  );
}
