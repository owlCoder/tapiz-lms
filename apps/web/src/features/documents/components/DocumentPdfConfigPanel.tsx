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

  const title = section === "header" ? t("pdf.header") : t("pdf.footer");
  const description = section === "header" ? t("pdf.headerDescription") : t("pdf.footerDescription");
  const note = section === "header" ? t("pdf.logoComingSoon") : t("pdf.stampNote");

  return (
    <div className="flex h-full flex-col px-4 py-4" style={{ background: "var(--color-ink-200)" }}>
      <section
        className="grid min-h-0 flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] overflow-hidden rounded-md border"
        style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-300)" }}
      >
        <div className="flex flex-col border-r px-5 py-5" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-sm border" style={{ borderColor: "var(--color-border)", color: "var(--color-primary-300)", background: "color-mix(in srgb, var(--color-ink-200) 94%, transparent)" }}>
              {section === "header" ? <Icon.FileText size={16} /> : <Icon.Report size={16} />}
            </div>
            <div>
              <p className="text-base font-semibold" style={{ color: "var(--color-txt-1)" }}>{title}</p>
              <p className="mt-1 max-w-sm text-sm leading-6" style={{ color: "var(--color-txt-3)" }}>{description}</p>
            </div>
          </div>

          <div className="mt-5 rounded-sm border p-4" style={{ borderColor: "var(--color-border)", background: "color-mix(in srgb, var(--color-ink-200) 88%, transparent)" }}>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--color-txt-4)" }}>
              {section === "header" ? t("pdf.header") : t("pdf.footer")}
            </div>
            <div
              className="rounded-sm border bg-white px-5 py-4"
              style={{ borderColor: "#dbe4ee", minHeight: section === "header" ? 164 : 146 }}
            >
              {section === "header" ? (
                <div className="space-y-2 border-b pb-3 text-[12px]" style={{ borderColor: "#dbe4ee", color: "#334155" }}>
                  <div className="font-semibold" style={{ color: "#111827" }}>{header.universityName || t("pdf.university")}</div>
                  <div>{header.facultyName || t("pdf.faculty")}</div>
                  <div>{header.subjectName || t("pdf.subject")}</div>
                  <div>{header.academicYear || t("pdf.academicYear")}</div>
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between">
                  <div className="text-[12px]" style={{ color: "#475569" }}>{footer.customText || t("pdf.customText")}</div>
                  <div className="mt-10 flex items-center justify-between border-t pt-3 text-[11px]" style={{ borderColor: "#dbe4ee", color: "#64748b" }}>
                    <span>{footer.showPageNumber ? "1 / 3" : " "}</span>
                    <span style={{ fontStyle: "italic", color: "#94a3b8" }}>{t("pdf.stamp")}</span>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-3 text-xs leading-5" style={{ color: "var(--color-txt-4)" }}>{note}</p>
          </div>
        </div>

        <div className="flex flex-col px-5 py-5">
          <div className="mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--color-txt-4)" }}>
              {section === "header" ? t("pdf.header") : t("pdf.footer")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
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
                <label
                  className="flex items-center gap-3 rounded-sm border px-3 py-3 text-sm"
                  style={{ color: "var(--color-txt-2)", borderColor: "var(--color-border)", background: "color-mix(in srgb, var(--color-ink-200) 88%, transparent)" }}
                >
                  <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
                    onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
                  {t("pdf.pageNumber")}
                </label>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
