import { Button, Checkbox, Input, Select, Trash } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";
import type { FooterAlign, FooterConfig, PageNumberFormat } from "../../models/DocumentConfig";

const ALIGNS: FooterAlign[] = ["left", "center", "right"];
const FORMATS: PageNumberFormat[] = ["plain", "withTotal", "withLabel"];

interface FooterSectionProps {
  footer: FooterConfig;
  editable: boolean;
  onChange: (next: FooterConfig) => void;
}

export function FooterSection({ footer, editable, onChange }: FooterSectionProps) {
  const { t } = useTranslation("documents");
  const set = (patch: Partial<FooterConfig>) => onChange({ ...footer, ...patch });
  const filled = !!footer.customText?.trim() || !!footer.showPageNumber;
  const aligns = ALIGNS.map((align) => <option key={align} value={align}>{t(`pdf.align_${align}`)}</option>);

  return (
    <InspectorSection title={t("pdf.footer")} collapsible defaultOpen={false}>
      <Input disabled={!editable} placeholder={t("pdf.customText")} aria-label={t("pdf.customText")} value={footer.customText ?? ""} onChange={(event) => set({ customText: event.target.value })} />
      <label className="block">
        <span className="label">{t("pdf.alignment")}</span>
        <Select disabled={!editable} value={footer.customTextAlign ?? "left"} onChange={(event) => set({ customTextAlign: event.target.value as FooterAlign })}>{aligns}</Select>
      </label>
      <Checkbox disabled={!editable} checked={!!footer.showPageNumber} onChange={(event) => set({ showPageNumber: event.target.checked })} label={t("pdf.pageNumber")} />
      {footer.showPageNumber && (
        <div className="grid grid-cols-2 gap-2">
          <Select aria-label={t("pdf.format")} disabled={!editable} value={footer.pageNumberFormat ?? "withTotal"} onChange={(event) => set({ pageNumberFormat: event.target.value as PageNumberFormat })}>
            {FORMATS.map((format) => <option key={format} value={format}>{t(`pdf.pageFormat_${format}`)}</option>)}
          </Select>
          <Select aria-label={t("pdf.alignment")} disabled={!editable} value={footer.pageNumberAlign ?? "right"} onChange={(event) => set({ pageNumberAlign: event.target.value as FooterAlign })}>{aligns}</Select>
        </div>
      )}
      {editable && filled && (
        <Button variant="ghost" size="sm" icon={<Trash size={14} />} onClick={() => onChange({})}>{t("pdf.clearFooter")}</Button>
      )}
    </InspectorSection>
  );
}
