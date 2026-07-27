import { useTranslation } from "react-i18next";
import { Input, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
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

  // Drives the clear buttons: an already-empty band has nothing to reset.
  const hasHeaderContent = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .some((value) => !!value?.trim());
  const hasFooterContent = !!footer.customText?.trim() || !!footer.showPageNumber;

  /* Outer chrome (height, border, background, scrolling) belongs to the ribbon wrapper in
     `DocumentEditor`, so every tab is exactly the same height. */
  return (
    <>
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
          <ClearButton
            label={t("pdf.clearHeader")}
            disabled={!editable || !hasHeaderContent}
            onClick={() => onChange({ headerConfig: {}, footerConfig: footer })}
          />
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
              <label className="flex h-8 cursor-pointer items-center gap-2 px-1 text-xs text-txt-2">
                <input type="checkbox" disabled={!editable} checked={!!footer.showPageNumber}
                  onChange={(e) => setFooter({ showPageNumber: e.target.checked })} />
                {t("pdf.pageNumber")}
              </label>
            </Field>
            <Field label={t("pdf.format")}>
              <Select
                disabled={!editable || !footer.showPageNumber}
                value={footer.pageNumberFormat ?? "withTotal"}
                onChange={(e) => setFooter({ pageNumberFormat: e.target.value as PageNumberFormat })}
                className="h-8 rounded-lg border border-border/60 bg-ink-300 px-2 text-xs text-txt-1 outline-none transition-colors focus:border-primary-300/50 disabled:opacity-50"
              >
                {PAGE_FORMAT_OPTIONS.map((f) => (
                  <option key={f} value={f}>{t(`pdf.pageFormat_${f}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("pdf.alignment")}>
              <AlignSelect
                disabled={!editable || !footer.showPageNumber}
                value={footer.pageNumberAlign ?? "right"}
                onChange={(v) => setFooter({ pageNumberAlign: v })}
                t={t}
              />
            </Field>
            <ClearButton
              label={t("pdf.clearFooter")}
              disabled={!editable || !hasFooterContent}
              onClick={() => onChange({ headerConfig: header, footerConfig: {} })}
            />
          </RibbonGroup>
        </>
      )}
    </>
  );
}

/** Resets one band back to empty, so it stops rendering on the page entirely. */
function ClearButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <div className="flex items-end self-stretch pb-0.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={label}
        className="flex h-8 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 text-xs text-txt-2 transition-colors hover:bg-ink-300 hover:text-txt-1 disabled:pointer-events-none disabled:opacity-40"
      >
        <Icon.Trash size={13} />
        {label}
      </button>
    </div>
  );
}

function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-between border-r border-border/60 px-3 py-1">
      <div className="flex flex-1 items-center gap-2.5">{children}</div>
      <div className="pt-1 text-center text-3xs font-semibold uppercase tracking-[0.08em] text-txt-4">
        {label}
      </div>
    </div>
  );
}

/* Wide enough that a real value is readable while typing: at the previous 8rem the placeholders
   themselves ("Назив универзитета") already truncated mid-word, so the field never showed what it
   was for. The ribbon scrolls horizontally, so breathing room here costs nothing. */
function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 ${wide ? "w-72" : "w-44"}`}>
      <span className="text-2xs font-medium text-txt-4">{label}</span>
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
    <Select
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value as FooterAlign)}
      className="h-8 rounded-lg border border-border/60 bg-ink-300 px-2 text-xs text-txt-1 outline-none transition-colors focus:border-primary-300/50 disabled:opacity-50"
    >
      {ALIGN_OPTIONS.map((a) => (
        <option key={a} value={a}>{t(`pdf.align_${a}`)}</option>
      ))}
    </Select>
  );
}
