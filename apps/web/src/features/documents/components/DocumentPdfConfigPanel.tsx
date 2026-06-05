import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import type { HeaderConfig, FooterConfig, FooterAlign, PageNumberFormat } from "../models/DocumentConfig";

const ALIGN_OPTIONS: FooterAlign[] = ["left", "center", "right"];
const PAGE_FORMAT_OPTIONS: PageNumberFormat[] = ["plain", "withTotal", "withLabel"];

interface Props {
  section: "header" | "footer";
  header: HeaderConfig;
  footer: FooterConfig;
  editable: boolean;
  onChange: (next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => void;
}

/**
 * Header/footer settings rendered as a Word-style ribbon strip above the live document, so the page
 * stays visible and updates as you type. The Tapiz stamp is always present and not editable.
 */
export function DocumentPdfConfigPanel({ section, header, footer, editable, onChange }: Props) {
  const { t } = useTranslation("documents");

  const setHeader = (patch: Partial<HeaderConfig>) =>
    onChange({ headerConfig: { ...header, ...patch }, footerConfig: footer });
  const setFooter = (patch: Partial<FooterConfig>) =>
    onChange({ headerConfig: header, footerConfig: { ...footer, ...patch } });

  const note = section === "header" ? t("pdf.logoComingSoon") : t("pdf.footerNote");

  return (
    <div
      className="flex items-stretch gap-0 overflow-x-auto px-1 py-1"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      {section === "header" ? (
        <RibbonGroup label={t("pdf.header")}>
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
        </RibbonGroup>
      ) : (
        <>
          <RibbonGroup label={t("pdf.footerText")}>
            <Field label={t("pdf.customText")} wide>
              <Input disabled={!editable} placeholder={t("pdf.customText")} value={footer.customText ?? ""}
                onChange={(e) => setFooter({ customText: e.target.value })} />
            </Field>
            <Field label={t("pdf.alignment")}>
              <AlignSelect
                disabled={!editable}
                value={footer.customTextAlign ?? "left"}
                onChange={(v) => setFooter({ customTextAlign: v })}
                t={t}
              />
            </Field>
          </RibbonGroup>

          <RibbonGroup label={t("pdf.pageNumber")}>
            <Field label={t("pdf.show")}>
              <label
                className="flex h-8 cursor-pointer items-center gap-2 px-1 text-xs"
                style={{ color: "var(--color-txt-2)" }}
              >
                <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
                  onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
                {t("pdf.pageNumber")}
              </label>
            </Field>
            <Field label={t("pdf.format")}>
              <select
                disabled={!editable || !footer.showPageNumber}
                value={footer.pageNumberFormat ?? "withTotal"}
                onChange={(e) => setFooter({ pageNumberFormat: e.target.value as PageNumberFormat })}
                className="h-8 rounded-sm px-2 text-xs outline-none disabled:opacity-50"
                style={{ color: "var(--color-txt-1)", background: "var(--color-ink-400)", border: "1px solid var(--color-border)" }}
              >
                {PAGE_FORMAT_OPTIONS.map((f) => (
                  <option key={f} value={f}>{t(`pdf.pageFormat_${f}`)}</option>
                ))}
              </select>
            </Field>
            <Field label={t("pdf.alignment")}>
              <AlignSelect
                disabled={!editable || !footer.showPageNumber}
                value={footer.pageNumberAlign ?? "right"}
                onChange={(v) => setFooter({ pageNumberAlign: v })}
                t={t}
              />
            </Field>
          </RibbonGroup>
        </>
      )}

      <div className="flex max-w-55 items-center px-3">
        <p className="text-[11px] leading-4" style={{ color: "var(--color-txt-4)" }}>{note}</p>
      </div>
    </div>
  );
}

function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-between px-2 py-1" style={{ borderRight: "1px solid var(--color-border)" }}>
      <div className="flex flex-1 items-center gap-2">{children}</div>
      <div className="pt-1 text-center text-[8px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-txt-4)" }}>
        {label}
      </div>
    </div>
  );
}

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 ${wide ? "w-56" : "w-32"}`}>
      <span className="text-[10px] font-medium" style={{ color: "var(--color-txt-4)" }}>{label}</span>
      {children}
    </label>
  );
}

function AlignSelect({ value, disabled, onChange, t }: {
  value: FooterAlign;
  disabled?: boolean;
  onChange: (value: FooterAlign) => void;
  t: (key: string) => string;
}) {
  return (
    <select
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value as FooterAlign)}
      className="h-8 rounded-sm px-2 text-xs outline-none disabled:opacity-50"
      style={{ color: "var(--color-txt-1)", background: "var(--color-ink-400)", border: "1px solid var(--color-border)" }}
    >
      {ALIGN_OPTIONS.map((a) => (
        <option key={a} value={a}>{t(`pdf.align_${a}`)}</option>
      ))}
    </select>
  );
}
