import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import type { HeaderConfig, FooterConfig } from "../models/DocumentConfig";

interface Props {
  header: HeaderConfig;
  footer: FooterConfig;
  editable: boolean;
  onChange: (next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => void;
}

/** Configures the PDF header (text) and footer. The Tapiz stamp is always present and not editable. */
export function DocumentPdfConfigPanel({ header, footer, editable, onChange }: Props) {
  const { t } = useTranslation("documents");

  const setHeader = (patch: Partial<HeaderConfig>) =>
    onChange({ headerConfig: { ...header, ...patch }, footerConfig: footer });
  const setFooter = (patch: Partial<FooterConfig>) =>
    onChange({ headerConfig: header, footerConfig: { ...footer, ...patch } });

  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 py-3"
      style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
    >
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>{t("pdf.header")}</p>
        <Input disabled={!editable} placeholder={t("pdf.university")} value={header.universityName ?? ""}
          onChange={(e) => setHeader({ universityName: e.target.value })} />
        <Input disabled={!editable} placeholder={t("pdf.faculty")} value={header.facultyName ?? ""}
          onChange={(e) => setHeader({ facultyName: e.target.value })} />
        <Input disabled={!editable} placeholder={t("pdf.subject")} value={header.subjectName ?? ""}
          onChange={(e) => setHeader({ subjectName: e.target.value })} />
        <Input disabled={!editable} placeholder={t("pdf.academicYear")} value={header.academicYear ?? ""}
          onChange={(e) => setHeader({ academicYear: e.target.value })} />
        <p className="text-[11px]" style={{ color: "var(--color-txt-4)" }}>{t("pdf.logoComingSoon")}</p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>{t("pdf.footer")}</p>
        <Input disabled={!editable} placeholder={t("pdf.customText")} value={footer.customText ?? ""}
          onChange={(e) => setFooter({ customText: e.target.value })} />
        <label className="flex items-center gap-2 text-xs" style={{ color: "var(--color-txt-3)" }}>
          <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
            onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
          {t("pdf.pageNumber")}
        </label>
        <p className="text-[11px]" style={{ color: "var(--color-txt-4)" }}>{t("pdf.stampNote")}</p>
      </div>
    </div>
  );
}
