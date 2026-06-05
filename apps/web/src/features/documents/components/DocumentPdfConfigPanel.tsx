import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { HeaderConfig, FooterConfig } from "../models/DocumentConfig";

interface Props {
  section: "header" | "footer";
  header: HeaderConfig;
  footer: FooterConfig;
  editable: boolean;
  onChange: (next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => void;
}

/** Configures the PDF header (text) and footer. The Tapiz stamp is always present and not editable. */
export function DocumentPdfConfigPanel({ section, header, footer, editable, onChange }: Props) {
  const { t } = useTranslation("documents");

  const setHeader = (patch: Partial<HeaderConfig>) =>
    onChange({ headerConfig: { ...header, ...patch }, footerConfig: footer });
  const setFooter = (patch: Partial<FooterConfig>) =>
    onChange({ headerConfig: header, footerConfig: { ...footer, ...patch } });

  return (
    <div
      className="flex h-full flex-col px-5 py-5"
      style={{ background: "var(--color-ink-200)" }}
    >
      <section className="rounded-md border px-5 py-5" style={{ borderColor: "var(--color-border)", background: "var(--color-ink-300)" }}>
        <div className="mb-5 flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-sm border" style={{ borderColor: "var(--color-border)", color: "var(--color-primary-300)", background: "var(--color-ink-200)" }}>
            {section === "header" ? <Icon.FileText size={16} /> : <Icon.Report size={16} />}
          </div>
          <div>
            <p className="text-lg font-semibold" style={{ color: "var(--color-txt-1)" }}>{section === "header" ? t("pdf.header") : t("pdf.footer")}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--color-txt-3)" }}>{section === "header" ? t("pdf.headerDescription") : t("pdf.footerDescription")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {section === "header" ? (
            <>
              <Input disabled={!editable} placeholder={t("pdf.university")} value={header.universityName ?? ""}
                onChange={(e) => setHeader({ universityName: e.target.value })} />
              <Input disabled={!editable} placeholder={t("pdf.faculty")} value={header.facultyName ?? ""}
                onChange={(e) => setHeader({ facultyName: e.target.value })} />
              <Input disabled={!editable} placeholder={t("pdf.subject")} value={header.subjectName ?? ""}
                onChange={(e) => setHeader({ subjectName: e.target.value })} />
              <Input disabled={!editable} placeholder={t("pdf.academicYear")} value={header.academicYear ?? ""}
                onChange={(e) => setHeader({ academicYear: e.target.value })} />
            </>
          ) : (
            <>
              <Input disabled={!editable} placeholder={t("pdf.customText")} value={footer.customText ?? ""}
                onChange={(e) => setFooter({ customText: e.target.value })} />
              <label className="flex items-center gap-3 rounded-sm border px-3 py-3 text-sm"
                style={{ color: "var(--color-txt-2)", borderColor: "var(--color-border)", background: "var(--color-ink-200)" }}>
                <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
                  onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
                {t("pdf.pageNumber")}
              </label>
            </>
          )}
        </div>

        <div className="mt-4 border-t pt-3 text-xs" style={{ borderColor: "var(--color-border)", color: "var(--color-txt-4)" }}>
          {section === "header" ? t("pdf.logoComingSoon") : t("pdf.stampNote")}
        </div>
      </section>
    </div>
  );
}
