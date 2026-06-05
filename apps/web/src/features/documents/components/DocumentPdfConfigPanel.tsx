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
    <div className="h-full overflow-auto px-6 py-6" style={{ background: "var(--color-ink-200)" }}>
      <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-2">
        {/* Live paper preview */}
        <section className="flex flex-col">
          <SectionLabel icon={section === "header" ? <Icon.FileText size={14} /> : <Icon.Report size={14} />}>
            {t("pdf.preview")}
          </SectionLabel>
          <PaperPreview section={section} header={header} footer={footer} t={t} />
          <p className="mt-3 text-xs leading-5" style={{ color: "var(--color-txt-4)" }}>{note}</p>
        </section>

        {/* Form */}
        <section className="flex flex-col">
          <SectionLabel icon={<Icon.Edit size={14} />}>{title}</SectionLabel>
          <p className="mb-4 text-sm leading-6" style={{ color: "var(--color-txt-3)" }}>{description}</p>

          <div className="grid grid-cols-1 gap-3">
            {section === "header" ? (
              <>
                <Field label={t("pdf.university")}>
                  <Input disabled={!editable} placeholder={t("pdf.university")} value={header.universityName ?? ""}
                    onChange={(e) => setHeader({ universityName: e.target.value })} />
                </Field>
                <Field label={t("pdf.faculty")}>
                  <Input disabled={!editable} placeholder={t("pdf.faculty")} value={header.facultyName ?? ""}
                    onChange={(e) => setHeader({ facultyName: e.target.value })} />
                </Field>
                <Field label={t("pdf.subject")}>
                  <Input disabled={!editable} placeholder={t("pdf.subject")} value={header.subjectName ?? ""}
                    onChange={(e) => setHeader({ subjectName: e.target.value })} />
                </Field>
                <Field label={t("pdf.academicYear")}>
                  <Input disabled={!editable} placeholder={t("pdf.academicYear")} value={header.academicYear ?? ""}
                    onChange={(e) => setHeader({ academicYear: e.target.value })} />
                </Field>
              </>
            ) : (
              <>
                <Field label={t("pdf.customText")}>
                  <Input disabled={!editable} placeholder={t("pdf.customText")} value={footer.customText ?? ""}
                    onChange={(e) => setFooter({ customText: e.target.value })} />
                </Field>
                <label
                  className="flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-3 text-sm transition-colors"
                  style={{ color: "var(--color-txt-2)", borderColor: "var(--color-border)", background: "var(--color-ink-200)" }}
                >
                  <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
                    onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
                  {t("pdf.pageNumber")}
                </label>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--color-txt-4)" }}>
      <span style={{ color: "var(--color-primary-300)" }}>{icon}</span>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{label}</span>
      {children}
    </label>
  );
}

/** White A4-style snippet that mirrors how the header/footer appears on the printed page. */
function PaperPreview({ section, header, footer, t }: {
  section: "header" | "footer";
  header: HeaderConfig;
  footer: FooterConfig;
  t: (key: string) => string;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-sm bg-white shadow-md"
      style={{ border: "1px solid #d9e2ec", minHeight: 180 }}
    >
      <span className="absolute inset-y-0 left-0 w-0.75" style={{ background: "linear-gradient(180deg, #22d3ee 0%, #0891b2 100%)" }} />
      <div className="px-6 py-5">
        {section === "header" ? (
          <div className="space-y-1.5 border-b pb-4 text-[12px]" style={{ borderColor: "#dbe4ee", color: "#334155" }}>
            <div className="font-semibold" style={{ color: "#111827" }}>{header.universityName || t("pdf.university")}</div>
            <div>{header.facultyName || t("pdf.faculty")}</div>
            <div>{header.subjectName || t("pdf.subject")}</div>
            <div>{header.academicYear || t("pdf.academicYear")}</div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-between">
            <div className="space-y-1.5 text-[11px]" style={{ color: "#cbd5e1" }}>
              <div className="h-1.5 w-3/4 rounded-full" style={{ background: "#eef2f7" }} />
              <div className="h-1.5 w-2/3 rounded-full" style={{ background: "#eef2f7" }} />
            </div>
            <div className="mt-12 flex items-center justify-between border-t pt-3 text-[11px]" style={{ borderColor: "#dbe4ee", color: "#64748b" }}>
              <span>{footer.customText || t("pdf.customText")}</span>
              <span>{footer.showPageNumber ? "1 / 3" : ""}</span>
              <span style={{ fontStyle: "italic", color: "#94a3b8" }}>{t("pdf.stamp")}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
